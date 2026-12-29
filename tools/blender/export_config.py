"""Part 6 canonical pack map. Locations/scales verbatim build_whole_build_assembly_v5.py.
Cancelled 25-27 and v1 sofa/dining/room1/kitchen39/zone never exported."""
PACKS=[
 dict(id="core-living-foyer-puja",file="core-living-foyer-puja.glb",tier=0,budget_mb=4.0,tri_budget=120000,
  blender_origin=[6.06,0.81,0],scale=1.2,rotation_y=0,replaces_cells=["Drawing","DrawingWest","EntranceFoyer","KitchenBlock"],
  sources=[("zone-assembly/zone-assembly-v2.blend",["ITEM_01_FoyerDoubleDoor","ITEM_02a_ConsoleMirror","ITEM_02b_FoyerRug","ITEM_02c_Planter","ITEM_03_TVMediaWall","ITEM_04_SofaSet_v2","ITEM_05_DiningSet_v2","ITEM_06_PujaBackWallDrawer","ITEM_07_PujaIdolPlatform","ITEM_08_PujaSideCabinet"])]),
 dict(id="deck-pool",file="deck-pool.glb",tier=1,budget_mb=2.2,tri_budget=80000,
  blender_origin=[7.55,10.42,0],scale=0.36,rotation_y=0,replaces_cells=["DeckPool"],
  sources=[("deck-assembly/deck-assembly.blend",[f"ITEM_{n}_{s}" for n,s in [(45,"Pool"),(46,"Pergola"),(47,"Sofa"),(48,"Loungers"),(49,"DiningBar"),(50,"Planters"),(51,"RailingLights"),(52,"Fireplace")]])]),
 dict(id="kitchen-pantry",file="kitchen-pantry.glb",tier=1,budget_mb=2.2,tri_budget=80000,
  blender_origin=[0.05,0.50,0],scale=0.64,rotation_y=0,replaces_cells=["KitchenBlock"],
  sources=[("kitchen-assembly/kitchen-assembly.blend",["ITEM_37_IslandStools","ITEM_38_Counters","ITEM_39v2_HobSink","ITEM_40_ApplianceTower","ITEM_41_PantryShelving","ITEM_42_PantryCabinets","ITEM_43_Utility","ITEM_44_Breakfast"])]),
 dict(id="bed1-upper",file="bed1-upper.glb",tier=1,budget_mb=2.2,tri_budget=80000,
  blender_origin=[14.61,4.57,0],scale=0.78,rotation_y=0,replaces_cells=["Bedroom1","BathWardrobeEast"],
  sources=[("upper-bedroom-assembly/upper-bedroom-assembly.blend",["ITEM_09_TVSection","ITEM_10_BedSet","ITEM_11_Couch","ITEM_12a_SideTable","ITEM_12b_RoundSeat","ITEM_13_TubShower","ITEM_14_Vanity","ITEM_15_PotWall","ITEM_16_ClosetLong","ITEM_17_ClosetMedium1","ITEM_18_ClosetMedium2"])]), # no UPPER_Shell
 dict(id="bed2-lower",file="bed2-lower.glb",tier=2,budget_mb=1.8,tri_budget=80000,
  blender_origin=[16.45,2.30,0],scale=0.72,rotation_y=0,replaces_cells=["Bedroom2"],
  sources=[("lower-bedroom-assembly/lower-bedroom-assembly.blend",None)]),
 dict(id="rooms-123",file="rooms-123.glb",tier=2,budget_mb=1.8,tri_budget=80000,
  blender_origin=[12.05,3.20,0],scale=0.58,rotation_y=0,replaces_cells=["Dressing","WardrobeSouth","WashroomSouth"],
  sources=[("22-room1-powder-wc/22-room1-makeup-storage-v2.blend",["22A_Makeup_Vanity","22B_Storage_Cabinet","22C_Stool_Decor","22D_Lighting"]),
           ("23-room2-lower-walkin-closet/23-room2-lower-walkin-closet.blend",["23A_EastAlmirahRun","23B_NorthAlmirahRun","23C_HangingClothes_Shelves","23D_Drawers_ShoeShelf","23E_Mirror_Ottoman_Rug","23F_Lighting_LED"]),
           ("24-room3-lower-bathroom/24-room3-lower-bathroom.blend",["24A_Vanity","24B_Mirror","24C_Shower","24D_WC_Pot","24E_Partition_Niche","24F_Towel_Storage","24G_Decor"])]),
 dict(id="bed3-gaming",file="bed3-gaming.glb",tier=2,budget_mb=2.2,tri_budget=80000,
  blender_origin=[0.05,6.95,0],scale=0.78,rotation_y=0,replaces_cells=["Bed3Block"],
  sources=[("bed3-assembly/bed3-assembly.blend",["ITEM_28_BedSet","ITEM_29_TVSection","ITEM_30a_Couch","ITEM_30b_SideTable","ITEM_30c_RoundSeat","ITEM_31_Wardrobe","ITEM_32_Gaming","ITEM_33_Vanity","ITEM_34_PotShower","ITEM_35_Balconies","ITEM_36_DeskChair"])]),
]
EXCLUDE_PREFIXES=("Ground","Studio","Label","Ceiling")
EXCLUDE_NAMES={"UPPER_Shell"}
DESIGN_RULES=["v2 sofa gapless/slanted","v2 dining 8 master chairs NO pendant","puja EMPTY no diya/agarbatti/statue",
 "kitchen ITEM_39v2 only","Room1 v2 makeup NO WC","Room2 closet NO tub/washer","Bed3 gaming dx:+0.25 doorway clearance",
 "cancelled 25-27 excluded","deck loungers inside bounds"]
def three_position(origin): return [origin[0]-10.0, origin[2], 6.9-origin[1]]
