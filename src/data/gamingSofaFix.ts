/** ITEM_32_Gaming verified defects (build_bed3_gaming_mini.py / bed3-assembly):
 * - Slanted armrest rear underside z=0.510 vs SofaBase top z=0.39 => 0.12m gap.
 * - Seat cushions leave 0.04m centre seam gap.
 * - At loc (7.0,3.3) scale .9 sofa west x=6.19 overlaps doorway x5.70..6.40 by .21m;
 *   sofa back only .03m from south wall; side table .42m from east wall. */
export const GAMING_OFFSET_FIX={dx:0.25,dy:0.02} as const;
export const GAMING_SOFA_FIX={
  armrestExtendDownToZ:0.35, // wedge/skirt flush into SofaBase, only top slopes 10deg
  cushionWidenEach:0.015,    // 4cm seam -> ~1cm tailored crease
  offset:GAMING_OFFSET_FIX,
  cleared:{sofaWestX:6.44,doorMargin:0.04,southWallGap:0.05,eastClearance:0.17},
} as const;
