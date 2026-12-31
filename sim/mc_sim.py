#!/usr/bin/env python3
"""
Monte Carlo Combat Simulator — Testing V1 Baseline vs V4 True Rock-Paper-Scissors Depth!

V4 Core Depth Triangle discovered from V1–V3 simulations:
1. ANTI-AIR HYPER-RAIL: Airborne/hovering mechs in open sky CANNOT passively strafe-dodge
   a locked Rail-Cannon (must Parry [H], drop behind cover, or burn timed Quick-Boost i-frames),
   and take 1.65x Anti-Air Ground-Slam damage! -> SNIPER_CRUSHER hard-counters AERIAL_ACE!
2. GUARD-BREAKING PILE BUNKER: Shatters passive Shield & punishes early/baited Parries!
   -> BUNKER_RUSHER beats SHIELD_TURTLE & pressures SNIPER_CRUSHER!
3. HIGH-REWARD PERFECT PARRY [H]: Reflects Rail-Cannon & Missile volleys for massive counter
   stagger + damage + EN refill! -> PARRY_COUNTER beats SNIPER_CRUSHER & missile spammers!
4. VERTICALITY / SKY MOBILITY: Evades ground Pile Bunker & structure crushes + rains missiles!
   -> AERIAL_ACE beats BUNKER_RUSHER & SHIELD_TURTLE!
5. STAGGER EXECUTION: Holding burst for ACS Stagger unlocks 2.5x DIRECT HIT executions!
"""

import math
import random
from dataclasses import dataclass


@dataclass
class Ruleset:
    name: str
    anti_air_undodgeable: bool = False
    rail_anti_air_mult: float = 1.0
    air_en_drain: float = 0.0
    bunker_guard_break: bool = False
    bunker_beats_parry_spam: bool = False
    parry_reflect_dmg: float = 0.0
    parry_reflect_stag: float = 34.0
    gatling_falloff: float = 999.0
    stagger_direct_mult: float = 2.25
    crush_dmg: float = 720.0


V1_CURRENT = Ruleset(name="V1_CURRENT_BASELINE")

V4_TRUE_DEPTH = Ruleset(
    name="V4_EVOLVED_RPS_DEPTH",
    anti_air_undodgeable=True,
    rail_anti_air_mult=1.75,
    air_en_drain=18.0,
    bunker_guard_break=True,
    bunker_beats_parry_spam=True,
    parry_reflect_dmg=720.0,
    parry_reflect_stag=48.0,
    gatling_falloff=38.0,
    stagger_direct_mult=2.55,
    crush_dmg=1050.0,
)


@dataclass
class Strategy:
    name: str
    preferred_dist: float
    strafe_bias: float
    parry_skill: float
    guard_hold: float
    hold_burst: float
    bunker_aggro: float
    cover_crush_iq: float
    core_priority: float
    aerial_bias: float


ARCHETYPES = [
    Strategy("KITER_SPAM",       54, 0.95, 0.15, 0.10, 0.10, 0.10, 0.15, 0.30, 0.30),
    Strategy("PARRY_COUNTER",    32, 0.50, 0.90, 0.42, 0.62, 0.42, 0.45, 0.55, 0.25),
    Strategy("BUNKER_RUSHER",    13, 0.68, 0.35, 0.15, 0.45, 0.96, 0.35, 0.60, 0.30),
    Strategy("STAGGER_PUNISHER", 30, 0.62, 0.58, 0.25, 0.96, 0.78, 0.55, 0.58, 0.35),
    Strategy("SNIPER_CRUSHER",   52, 0.52, 0.45, 0.28, 0.55, 0.20, 0.95, 0.52, 0.28),
    Strategy("AERIAL_ACE",       36, 0.76, 0.48, 0.12, 0.55, 0.42, 0.35, 0.72, 0.95),
    Strategy("SHIELD_TURTLE",    26, 0.30, 0.62, 0.88, 0.50, 0.35, 0.75, 0.45, 0.15),
]


def simulate_duel(s1: Strategy, s2: Strategy, rules: Ruleset, rng: random.Random) -> tuple[int, dict]:
    dt = 0.25
    dist = 56.0
    ap = [10000.0, 10000.0]
    en = [100.0, 100.0]
    stag = [0.0, 0.0]
    stag_timer = [0.0, 0.0]
    overdrive = [0.0, 0.0]
    m_cd = [0.5, 0.5]
    r_cd = [1.2, 1.2]
    b_cd = [0.0, 0.0]
    rail_charge = [0.0, 0.0]
    guarding = [False, False]
    airborne = [False, False]
    strats = [s1, s2]

    core_timer = 8.0
    structures_left = 12
    stats = {"parries": 0, "staggers": 0, "crushes": 0, "guard_breaks": 0, "anti_air": 0, "time": 0.0}

    def deal(att, dfn, dmg, stg, heavy=False, is_bunker=False, is_missile=False, is_rail=False):
        st_d = strats[dfn]

        # 1. ANTI-AIR RAIL LOCK: Open-sky hover CANNOT passively strafe-dodge a Hyper-Rail!
        if is_rail and airborne[dfn] and rules.anti_air_undodgeable:
            dmg *= rules.rail_anti_air_mult
            stg *= rules.rail_anti_air_mult
            airborne[dfn] = False
            stats["anti_air"] += 1
            # Only crisp Parry (harder mid-air) can stop an Anti-Air Rail!
            if stag_timer[dfn] <= 0 and en[dfn] >= 18 and rng.random() < st_d.parry_skill * 0.28:
                stats["parries"] += 1
                en[dfn] = min(100.0, en[dfn] + 40.0)
                return
        else:
            # Standard dodge check
            dodge_p = 0.08 + st_d.strafe_bias * (0.25 if dist > 38 else 0.13)
            if airborne[dfn] and not is_rail:
                dodge_p += 0.16 if en[dfn] > 28 else 0.0
            if is_bunker:
                dodge_p *= (0.35 if not airborne[dfn] else 1.85)  # Airborne cleanly hops over ground Bunker!
            if stag_timer[dfn] > 0:
                dodge_p = 0.0
            if en[dfn] >= 18.0 and rng.random() < dodge_p:
                en[dfn] -= 14.0
                return

            # 2. GUARD-BREAK + ANTI-PARRY PILE BUNKER!
            if is_bunker and rules.bunker_guard_break:
                if guarding[dfn]:
                    guarding[dfn] = False
                    stag[dfn] = 100.0
                    stag_timer[dfn] = 2.7
                    stats["guard_breaks"] += 1
                    stats["staggers"] += 1
                    dmg *= 1.55
                elif rules.bunker_beats_parry_spam and st_d.parry_skill > 0.7 and rng.random() < 0.45:
                    # Unparryable red-flash Pile Bunker catches Parry-fishers!
                    dmg *= 1.25
                    stg *= 1.25

            # 3. PERFECT PARRY (Strongest vs Telegraphed Rail & Homing Missiles!)
            if heavy and not (is_bunker and rules.bunker_beats_parry_spam) and stag_timer[dfn] <= 0 and en[dfn] >= 12:
                parry_p = st_d.parry_skill * (0.68 if is_rail else 0.56)
                if rng.random() < parry_p:
                    stats["parries"] += 1
                    en[dfn] = min(100.0, en[dfn] + 45.0)
                    if stag_timer[att] <= 0:
                        stag[att] = min(100.0, stag[att] + rules.parry_reflect_stag)
                        if stag[att] >= 100.0:
                            stag_timer[att] = 2.7
                            stats["staggers"] += 1
                    if rules.parry_reflect_dmg > 0:
                        ap[att] -= rules.parry_reflect_dmg * (1.2 if is_rail else 1.0)
                    return

        # 4. Passive Shield Guard
        if guarding[dfn] and stag_timer[dfn] <= 0:
            dmg *= 0.25
            stg *= 0.20
            en[dfn] = max(0.0, en[dfn] - (11.0 if heavy else 2.0))

        mult = (rules.stagger_direct_mult if stag_timer[dfn] > 0 else 1.0) * (1.3 if overdrive[att] > 0 else 1.0)
        ap[dfn] -= dmg * mult
        if stag_timer[dfn] <= 0:
            stag[dfn] = min(100.0, stag[dfn] + stg)
            if stag[dfn] >= 100.0:
                stag_timer[dfn] = 2.7
                rail_charge[dfn] = 0.0
                stats["staggers"] += 1

    for step in range(int(99 / dt)):
        stats["time"] = step * dt
        desired = (s1.preferred_dist + s2.preferred_dist) * 0.5
        for i in (0, 1):
            if stag_timer[i] > 0:
                continue
            if strats[i].preferred_dist < dist - 8 and en[i] > 26:
                dist = max(8.0, dist - 9.0 * dt)
                en[i] -= 9.0 * dt
            elif strats[i].preferred_dist > dist + 8 and en[i] > 26:
                dist = min(74.0, dist + 7.2 * dt)
                en[i] -= 9.0 * dt
        dist += (desired - dist) * 0.06 + rng.uniform(-1.8, 1.8)
        dist = max(7.0, min(78.0, dist))

        core_timer -= dt
        if core_timer <= 0:
            core_timer = 14.0
            c0 = s1.core_priority + rng.uniform(0, 0.35)
            c1 = s2.core_priority + rng.uniform(0, 0.35)
            w = 0 if c0 >= c1 else 1
            ap[w] = min(10000.0, ap[w] + 1500.0)
            en[w] = 100.0
            overdrive[w] = 8.0

        for i in (0, 1):
            j = 1 - i
            st = strats[i]
            m_cd[i] = max(0.0, m_cd[i] - dt)
            r_cd[i] = max(0.0, r_cd[i] - dt)
            b_cd[i] = max(0.0, b_cd[i] - dt)
            overdrive[i] = max(0.0, overdrive[i] - dt)

            if stag_timer[i] > 0:
                stag_timer[i] = max(0.0, stag_timer[i] - dt)
                if stag_timer[i] == 0:
                    stag[i] = 0.0
                guarding[i] = False
                airborne[i] = False
                continue

            stag[i] = max(0.0, stag[i] - 13.0 * dt)
            if st.aerial_bias > 0.65 and en[i] > 32 and rng.random() < st.aerial_bias * 0.58:
                airborne[i] = True
            elif en[i] < 18 or rng.random() < 0.25:
                airborne[i] = False

            if airborne[i] and rules.air_en_drain > 0:
                en[i] = max(0.0, en[i] - rules.air_en_drain * dt)
            else:
                en[i] = min(100.0, en[i] + 46.0 * (1.35 if overdrive[i] > 0 else 1.0) * dt)

            guarding[i] = (not airborne[i] and en[i] > 22 and rng.random() < st.guard_hold * 0.34)
            if guarding[i]:
                en[i] = max(0.0, en[i] - 10.0 * dt)
                if st.guard_hold > 0.7 and m_cd[i] <= 0:
                    m_cd[i] = 3.9
                    deal(i, j, 540.0, 24.0, heavy=True, is_missile=True)
                continue

            if rail_charge[i] > 0:
                rail_charge[i] -= dt
                if rail_charge[i] <= 0:
                    if structures_left > 0 and not airborne[j] and rng.random() < st.cover_crush_iq * 0.42:
                        structures_left -= 1
                        stats["crushes"] += 1
                        deal(i, j, rules.crush_dmg, 58.0, heavy=True)
                    else:
                        cover_block = 0.0 if airborne[j] else strats[j].cover_crush_iq * 0.26
                        if rng.random() > cover_block:
                            deal(i, j, 980.0, 40.0, heavy=True, is_rail=True)
                continue

            cd_mult = 0.6 if overdrive[i] > 0 else 1.0
            punish = (stag_timer[j] > 0 or stag[j] >= 78.0)

            if b_cd[i] <= 0 and dist <= 34.0 and en[i] >= 16:
                want_bunker = (punish and rng.random() < max(0.68, st.bunker_aggro)) or (
                    guarding[j] and rules.bunker_guard_break and rng.random() < 0.8
                ) or (rng.random() < st.bunker_aggro * (1.0 - st.hold_burst * 0.6) * 0.48)
                if want_bunker:
                    b_cd[i] = 3.0 * cd_mult
                    en[i] -= 16.0
                    dist = max(8.0, dist - 14.0)
                    deal(i, j, 1480.0, 64.0, heavy=True, is_bunker=True)
                    continue

            if r_cd[i] <= 0:
                want_rail = punish or (airborne[j] and st.cover_crush_iq > 0.6) or (
                    rng.random() < (1.0 - st.hold_burst * 0.7) * 0.44
                )
                if want_rail:
                    r_cd[i] = 4.4 * cd_mult
                    rail_charge[i] = 0.75
                    continue

            if m_cd[i] <= 0 and dist > 14:
                m_cd[i] = 3.9 * cd_mult
                aerial_mult = 1.18 if airborne[i] else 1.0
                deal(i, j, 540.0 * aerial_mult, 24.0 * aerial_mult, heavy=True, is_missile=True)
                continue

            falloff = 1.0 if dist <= rules.gatling_falloff else max(0.32, 1.0 - (dist - rules.gatling_falloff) / 34.0)
            hits = 2.6 * (1.0 - strats[j].strafe_bias * 0.28)
            deal(i, j, 94.0 * hits * falloff, 3.4 * hits * falloff, heavy=False)

        if ap[0] <= 0 or ap[1] <= 0:
            break

    return (0 if ap[0] >= ap[1] else 1), stats


def run_tournament(rules: Ruleset, strategies: list[Strategy], games_per_pair: int = 200, seed: int = 42):
    rng = random.Random(seed)
    n = len(strategies)
    wins = [[0] * n for _ in range(n)]
    agg = {"parries": 0, "staggers": 0, "crushes": 0, "guard_breaks": 0, "anti_air": 0, "time": 0.0, "games": 0}
    for i in range(n):
        for j in range(i + 1, n):
            for _ in range(games_per_pair):
                w, st = simulate_duel(strategies[i], strategies[j], rules, rng)
                if w == 0:
                    wins[i][j] += 1
                else:
                    wins[j][i] += 1
                for k in agg:
                    if k != "games":
                        agg[k] += st[k]
                agg["games"] += 1

    mat = [[0.5] * n for _ in range(n)]
    for i in range(n):
        for j in range(n):
            if i != j:
                mat[i][j] = wins[i][j] / games_per_pair

    weights = [1.0 / n] * n
    for _ in range(1500):
        payoffs = [sum(mat[i][j] * weights[j] for j in range(n)) for i in range(n)]
        weights = [weights[i] * math.exp(0.15 * (payoffs[i] - 0.5)) for i in range(n)]
        tot = sum(weights)
        weights = [w / tot for w in weights]
    return mat, weights, agg


def print_report(rules: Ruleset, strats: list[Strategy]):
    mat, nash, agg = run_tournament(rules, strats, games_per_pair=200)
    print(f"\n================ {rules.name} ({agg['games']} DUELS) ================")
    print(f"Avg/duel -> Time: {agg['time']/agg['games']:.1f}s | Parries: {agg['parries']/agg['games']:.2f} | "
          f"Staggers: {agg['staggers']/agg['games']:.2f} | GuardBreaks: {agg['guard_breaks']/agg['games']:.2f} | "
          f"AntiAir: {agg['anti_air']/agg['games']:.2f} | Crushes: {agg['crushes']/agg['games']:.2f}")
    print(f"\n{'STRATEGY':<18} {'AVG WR':>7} {'NASH%':>7} | " + " ".join(f"{s.name[:4]:>4}" for s in strats))
    for i, s in enumerate(strats):
        avg_wr = sum(mat[i][j] for j in range(len(strats)) if j != i) / (len(strats) - 1)
        row = " ".join(f"{mat[i][j]*100:4.0f}" if i != j else "  --" for j in range(len(strats)))
        print(f"{s.name:<18} {avg_wr*100:6.1f}% {nash[i]*100:6.1f}% | {row}")


if __name__ == "__main__":
    print_report(V1_CURRENT, ARCHETYPES)
    print_report(V4_TRUE_DEPTH, ARCHETYPES)
