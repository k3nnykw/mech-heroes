// Universal Web Gamepad Controller Handler
// Supports Nintendo Switch Pro Controller, Nintendo Switch Joy-Con Pair (iOS 16+/macOS/Chrome),
// Single Joy-Con fallback, Xbox, and PlayStation DualSense/DualShock over Bluetooth or USB.
//
// Armored Core VI-inspired Switch Mapping (standard layout):
//   Left Stick / D-Pad  -> 360-deg Hover Strafe
//   ZR (btn 7)          -> R-ARM Rotary Gatling (Hold)
//   ZL (btn 6)          -> L-ARM Pile Bunker Dash
//   L  (btn 4)          -> L-BACK 10-Cell Homing Missiles
//   R  (btn 5)          -> R-BACK Piercing Rail-Cannon
//   B  (btn 0, bottom)  -> Jump / Jet-Climb (Hold)
//   A  (btn 1) / Y (2)  -> Quick-Boost Turbo Dash
//   X  (btn 3, top)     -> Pulse Shield / Perfect Parry (Tap/Hold)
//   +  (btn 9, Start)   -> Start Sortie / Next Round
//   -  (btn 8, Select)  -> Cycle Stage

export class GamepadManager {
  constructor(onStatusChange) {
    this.onStatusChange = onStatusChange;
    this.connected = false;
    this.activeIndex = null;
    this.label = '';
    this.isSwitch = false;
    this.prev = new Array(20).fill(false);

    window.addEventListener('gamepadconnected', (e) => {
      this._attach(e.gamepad);
    });
    window.addEventListener('gamepaddisconnected', (e) => {
      if (this.activeIndex === e.gamepad.index) {
        this.connected = false;
        this.activeIndex = null;
        this.label = '';
        this.isSwitch = false;
        if (this.onStatusChange) this.onStatusChange(false, '');
      }
    });
  }

  _attach(gp) {
    if (!gp) return;
    this.connected = true;
    this.activeIndex = gp.index;
    const id = (gp.id || '').toLowerCase();
    this.isSwitch = id.includes('nintendo') || id.includes('switch') || id.includes('joy-con') || id.includes('pro controller') || id.includes('057e');
    this.label = this.isSwitch
      ? (id.includes('joy-con') ? 'JOY-CON' : 'SWITCH PRO')
      : (id.includes('dualsense') || id.includes('dualshock') || id.includes('sony') ? 'PLAYSTATION' : 'GAMEPAD');
    if (this.onStatusChange) this.onStatusChange(true, this.label);
  }

  _getActiveGamepad() {
    if (!navigator.getGamepads) return null;
    const pads = navigator.getGamepads();
    if (this.activeIndex !== null && pads[this.activeIndex] && pads[this.activeIndex].connected) {
      return pads[this.activeIndex];
    }
    for (const p of pads) {
      if (p && p.connected) {
        this._attach(p);
        return p;
      }
    }
    if (this.connected) {
      this.connected = false;
      this.activeIndex = null;
      if (this.onStatusChange) this.onStatusChange(false, '');
    }
    return null;
  }

  rumble(durationMs = 90, weak = 0.35, strong = 0.5) {
    const gp = this._getActiveGamepad();
    if (!gp || !gp.vibrationActuator || !gp.vibrationActuator.playEffect) return;
    try {
      gp.vibrationActuator.playEffect('dual-rumble', {
        startDelay: 0,
        duration: durationMs,
        weakMagnitude: Math.min(1, weak),
        strongMagnitude: Math.min(1, strong),
      });
    } catch (_) {
      // Safari / some Bluetooth drivers ignore playEffect cleanly
    }
  }

  poll() {
    const gp = this._getActiveGamepad();
    if (!gp) return null;

    const btn = (i) => {
      const b = gp.buttons[i];
      return b ? (b.pressed || b.value > 0.35) : false;
    };
    const justPressed = (i) => {
      const cur = btn(i);
      return cur && !this.prev[i];
    };

    // Detect single sideways Joy-Con (non-standard mapping or explicit "(L)" / "(R)" without paired triggers)
    const idLower = (gp.id || '').toLowerCase();
    const isSingleJoyCon = (idLower.includes('joy-con (l)') || idLower.includes('joy-con (r)')) && gp.buttons.length < 16;

    let moveX = 0;
    let moveY = 0;

    if (gp.axes && gp.axes.length >= 2) {
      let ax = gp.axes[0] || 0;
      let ay = -(gp.axes[1] || 0); // up on stick = +1 forward
      if (isSingleJoyCon && idLower.includes('(l)')) {
        // Sideways Left Joy-Con stick axes rotated 90deg
        const rx = -ay;
        const ry = ax;
        ax = rx; ay = ry;
      } else if (isSingleJoyCon && idLower.includes('(r)')) {
        const rx = ay;
        const ry = -ax;
        ax = rx; ay = ry;
      }
      const mag = Math.hypot(ax, ay);
      const deadzone = 0.16;
      if (mag > deadzone) {
        const scaled = Math.min(1, (mag - deadzone) / (1 - deadzone));
        moveX = (ax / mag) * scaled;
        moveY = (ay / mag) * scaled;
      }
    }

    // D-Pad fallback (buttons 12=Up, 13=Down, 14=Left, 15=Right)
    if (Math.abs(moveX) < 0.05 && Math.abs(moveY) < 0.05 && gp.buttons.length >= 16) {
      if (btn(14)) moveX -= 1;
      if (btn(15)) moveX += 1;
      if (btn(12)) moveY += 1;
      if (btn(13)) moveY -= 1;
    }

    // Standard AC6 / Switch Pro / Dual Joy-Con Mapping:
    // Triggers/Bumpers = 4 Weapons (ZR=Gatling, ZL=Pile Bunker, L=Missiles, R=Rail-Cannon)
    // Face Buttons = B(0)=Jump/Climb, A(1)/Y(2)=Quick-Boost, X(3)=Pulse Parry/Shield
    // Start(+)=9 Advance/Start, Select(-)=8 Cycle Stage
    const state = {
      moveX,
      moveY,
      fireGatling: btn(7),                                  // ZR hold
      wantBunker: justPressed(6),                           // ZL tap
      wantMissiles: justPressed(4),                         // L bumper
      wantRail: justPressed(5),                             // R bumper
      wantJump: justPressed(0) || justPressed(10),          // B (bottom) or L3
      holdJump: btn(0) || btn(10),                          // B hold to jet-climb
      wantBoost: justPressed(1) || justPressed(2),          // A (right) or Y (left)
      holdGuard: btn(3) || btn(11),                         // X (top) or R3 hold
      justGuard: justPressed(3) || justPressed(11),         // X tap -> Perfect Parry!
      wantStart: justPressed(9),                            // + / Start
      wantNextStage: justPressed(8),                        // - / Select
    };

    // Single Joy-Con compact remap if someone plays with just one half
    if (isSingleJoyCon) {
      state.fireGatling = btn(1) || btn(5);
      state.wantBoost = justPressed(0);
      state.wantJump = justPressed(2);
      state.holdJump = btn(2);
      state.wantMissiles = justPressed(4);
      state.wantRail = justPressed(3);
      state.wantBunker = justPressed(10);
      state.justGuard = justPressed(8);
      state.holdGuard = btn(8);
    }

    // Update previous button state snapshot
    const len = Math.min(this.prev.length, gp.buttons.length);
    for (let i = 0; i < len; i++) this.prev[i] = btn(i);

    return state;
  }
}
