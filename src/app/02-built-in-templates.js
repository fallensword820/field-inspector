/* ---------- Standard residential template ---------- */
const STD=[
 ['Grounds & Site',['Grading & drainage','Driveway','Walkways','Patio','Decks, porches & balconies','Exterior steps & railings','Fences & retaining walls','Vegetation & tree clearance']],
 ['Roof',['Roof covering','Flashing','Gutters & downspouts','Skylights','Chimney (exterior)','Roof vents & penetrations']],
 ['Exterior',['Siding / cladding','Trim, soffit & fascia','Exterior doors','Windows (exterior)','Caulking & sealants','Exterior outlets & lighting','Hose bibs']],
 ['Structure & Foundation',['Foundation walls','Basement / crawlspace','Floor structure','Columns & beams','Wall structure','Signs of water intrusion']],
 ['Attic & Insulation',['Attic access','Roof framing & sheathing','Insulation','Attic ventilation','Exhaust fan terminations']],
 ['Electrical',['Service entrance & meter','Main panel','Sub-panels','Grounding & bonding','Branch wiring','Outlets & switches','GFCI protection','AFCI protection','Smoke alarms','CO alarms']],
 ['Plumbing',['Main water shutoff','Water supply piping','Drain, waste & vent','Water heater','TPR valve & discharge','Fuel / gas lines','Sump pump','Well equipment','Septic (visual)']],
 ['Heating & Cooling',['Heating equipment','Cooling equipment','Ductwork & distribution','Filter','Thermostat','Fireplace / wood stove','Venting & flue']],
 ['Interior',['Walls & ceilings','Floors','Interior doors','Stairs & handrails']],
 ['Kitchen',['Cabinets & countertops','Sink & faucet','Dishwasher','Range / cooktop / oven','Microwave','Refrigerator','Disposal','Range hood / exhaust','Outlets & GFCI']],
 ['Bathroom',['Sink & faucet','Toilet','Tub / shower','Exhaust fan','Tile, grout & caulk','Outlets & GFCI']],
 ['Bedroom',['Walls & ceiling','Floor','Door','Windows & egress','Closet','Outlets & lighting','Smoke alarm']],
 ['Garage',['Garage door','Opener & auto-reverse','Firewall & fire door','Garage floor','Garage electrical']],
 ['Laundry',['Washer connections','Dryer vent']]];
/* Pre-written comments. Keys match item names; GEN applies to every item. */
const GEN=['Functional at the time of inspection.','Not accessible at the time of inspection; recommend evaluation once accessible.','Recommend further evaluation and repair by a qualified contractor.'];
const CM={
 'Grading & drainage':['Soil slopes toward the foundation in areas. Regrade so water flows away from the house at least 6 in. over the first 10 ft.','Low areas where water can pond near the foundation.'],
 'Driveway':['Typical settlement cracks noted. Seal cracks to limit water entry.','Trip hazard where slabs have heaved or settled.'],
 'Decks, porches & balconies':['Deck ledger not visibly lag-bolted or flashed at the house. Recommend evaluation by a qualified contractor.','Wood rot noted at deck boards / framing.','Guardrail missing or under 36 in. high where the drop exceeds 30 in.'],
 'Exterior steps & railings':['Handrail missing at steps with four or more risers.','Loose or damaged railing; safety hazard.'],
 'Vegetation & tree clearance':['Trees or shrubs in contact with the siding or roof. Trim back to allow airflow and limit pest access.'],
 'Roof covering':['Asphalt shingles appear in serviceable condition with normal wear for age.','Lifted, creased or missing shingles noted. Recommend repair by a licensed roofer.','Granule loss and curling indicate the roof is near the end of its service life. Budget for replacement.','Moss or debris accumulation on the roof surface.'],
 'Flashing':['Flashing loose, missing or improperly installed. Recommend repair by a licensed roofer.','Exposed fasteners at flashing should be sealed.'],
 'Gutters & downspouts':['Gutters full of debris. Clean and maintain.','Downspouts discharge too close to the foundation. Extend at least 4 ft from the house.','Gutter sections loose or sagging.'],
 'Chimney (exterior)':['Deteriorated mortar joints at the chimney. Recommend repointing by a qualified mason.','No chimney cap observed. Recommend installing a cap and spark arrestor.'],
 'Siding / cladding':['Damaged or loose siding noted. Repair to prevent water intrusion.','Siding in contact with soil. Maintain 6 in. clearance to grade.'],
 'Trim, soffit & fascia':['Wood rot noted at trim. Replace damaged material and paint.','Peeling paint; recommend scraping and repainting.'],
 'Windows (exterior)':['Failed thermal seal (fogging) noted at one or more window panes.','Missing or deteriorated caulk around window frames.'],
 'Hose bibs':['No anti-siphon / backflow device installed at the hose bib.','Hose bib leaks when operated.'],
 'Foundation walls':['Minor shrinkage cracks typical for this type of foundation. Monitor.','Horizontal or stair-step cracking noted. Recommend evaluation by a structural engineer.','Efflorescence on foundation walls indicates past moisture.'],
 'Basement / crawlspace':['Moisture or standing water in the crawlspace.','Vapor barrier missing, damaged or incomplete.','Evidence of past water intrusion (staining) in the basement.'],
 'Signs of water intrusion':['Active moisture detected with a moisture meter.','Staining noted; dry at the time of inspection.'],
 'Insulation':['Insulation appears adequate for the age of the home.','Insulation thin or displaced in areas. Recommend adding insulation.'],
 'Attic ventilation':['Inadequate attic ventilation. Signs of condensation or moisture.'],
 'Exhaust fan terminations':['Bathroom exhaust fan vents into the attic. Extend the duct to the exterior.'],
 'Service entrance & meter':['Overhead service drop clearance appears insufficient.','Vegetation in contact with service wires.'],
 'Main panel':['Double-tapped breaker(s) noted. Recommend correction by a licensed electrician.','Missing knockout covers / open slots in the panel cover.','Panel brand has a history of failures (e.g. Federal Pacific, Zinsco). Recommend evaluation by a licensed electrician.','Panel directory missing or incomplete.'],
 'Grounding & bonding':['Grounding electrode conductor not observed.','Gas piping bonding not observed.'],
 'Branch wiring':['Open splices / junction boxes without covers.','Extension cords used as permanent wiring.'],
 'Outlets & switches':['Open ground detected at outlet(s).','Reversed polarity detected at outlet(s).','Loose outlet(s) in the wall.'],
 'GFCI protection':['No GFCI protection at required locations. Recommend upgrade for safety.','GFCI device did not trip when tested.'],
 'Smoke alarms':['Smoke alarms missing in one or more required locations.','Smoke alarms older than 10 years. Recommend replacement.'],
 'CO alarms':['No carbon monoxide alarm observed. Recommend installing on each level and near sleeping areas.'],
 'Water supply piping':['Polybutylene piping observed. This material has a history of failures; recommend evaluation by a licensed plumber.','Corrosion on supply piping.'],
 'Drain, waste & vent':['Slow drainage noted.','Active leak at drain piping.','S-trap noted; does not meet current standards.'],
 'Water heater':['Water heater is near or beyond its typical service life of 10 to 15 years.','Corrosion or rust at the water heater tank or connections.','No drain pan where a leak could damage finished space.'],
 'TPR valve & discharge':['TPR discharge pipe missing or terminates too high. It should end 6 in. or less above the floor.'],
 'Fuel / gas lines':['Gas line not properly supported.','Sediment trap missing at the gas appliance.'],
 'Heating equipment':['Furnace operated normally using normal controls.','Heating system is near or beyond its typical service life. Budget for replacement.','Recommend annual servicing by a licensed HVAC contractor.'],
 'Cooling equipment':['Air conditioner not tested due to outdoor temperature below 65°F.','Temperature differential outside the normal range of 14 to 22°F.'],
 'Filter':['Air filter dirty. Replace now and on a regular schedule.'],
 'Fireplace / wood stove':['Recommend a Level 2 chimney inspection by a certified sweep before use.','Creosote buildup observed in the firebox / flue.'],
 'Walls & ceilings':['Typical cosmetic cracks noted.','Water staining on the ceiling. Dry at the time of inspection; ask the seller about past leaks.'],
 'Floors':['Floor slopes noticeably in areas.','Damaged or worn floor covering.'],
 'Interior doors':['Door rubs the frame or does not latch.','Door stop missing.'],
 'Stairs & handrails':['Handrail missing or not graspable.','Baluster spacing exceeds 4 in.; child safety hazard.'],
 'Sink & faucet':['Leak observed under the sink.','Faucet loose at the countertop.'],
 'Dishwasher':['No high loop or air gap at the dishwasher drain line.','Dishwasher operated through a normal cycle.'],
 'Range / cooktop / oven':['No anti-tip bracket installed on the range.','One or more burners did not operate.'],
 'Toilet':['Toilet loose at the floor. Reset with a new wax ring.','Toilet runs continuously.'],
 'Tub / shower':['Missing or deteriorated caulk at the tub / shower.','Loose or cracked tile at the shower surround.'],
 'Exhaust fan':['No exhaust fan in the bathroom. A window is present.','Exhaust fan inoperable or noisy.'],
 'Windows & egress':['Bedroom window does not meet egress size requirements.','Window difficult to open or will not stay open.'],
 'Garage door':['Damaged garage door panel(s).'],
 'Opener & auto-reverse':['Garage door did not reverse when meeting resistance. Safety hazard; adjust or repair.','Photo-eye sensors mounted too high (should be about 6 in. above the floor).'],
 'Firewall & fire door':['Door between the garage and house is not fire-rated or not self-closing.','Penetrations in the garage firewall should be sealed.'],
 'Dryer vent':['Dryer vent uses foil or vinyl flex duct. Replace with rigid metal duct.','Dryer vent lint buildup. Clean for fire safety.']
};
const commentsFor=n=>[...(CM[n]||[]),...GEN];
function makeStdTemplate(){
  return {id:'tpl-standard',name:'Standard Residential',updatedAt:Date.now(),
    sections:STD.map(([n,items])=>({id:uid(),name:n,items:items.map(i=>({id:uid(),name:i,comments:commentsFor(i),mats:MATS[i]?[...MATS[i]]:undefined}))}))};
}
/* Pre-Drywall Inspection template. Code references use 2018 IRC section numbering
   (the base of the 2020 Indiana Residential Code). Each item: [name, [comments...]] */
const FIX=' Recommend correction by the builder and verification before drywall is installed.';
const PD_GEN=[
 'Installed and appeared in serviceable condition at the time of inspection.',
 'Not yet installed or not complete at the time of inspection. Recommend verifying completion before drywall is installed.',
 'Not visible or not accessible at the time of inspection.',
 'Recommend further evaluation and correction by the builder or a qualified contractor before drywall is installed.'];
const PD=[
['Site & Exterior Envelope',[
 ['Grading & drainage',[
  'Grade does not slope away from the foundation. IRC R401.3 requires a fall of at least 6 in. within the first 10 ft.'+FIX,
  'Downspouts not yet installed or discharge next to the foundation. Recommend extensions and splash blocks directing water away from the house.']],
 ['Weather-resistive barrier',[
  'House wrap torn, missing or not lapped shingle-style at one or more locations. IRC R703.2 requires a water-resistive barrier over studs or sheathing, lapped to shed water.'+FIX,
  'House wrap seams not taped where required by the manufacturer\'s installation instructions.'+FIX]],
 ['Window & door flashing',[
  'Window or door opening flashing missing, reverse-lapped or incomplete. IRC R703.4 requires flashing at exterior window and door openings installed to prevent water entry into the wall cavity.'+FIX,
  'Sill pan flashing not observed at the exterior door. IRC R703.4 and the door manufacturer\'s instructions require flashing at door sills.'+FIX]],
 ['Kick-out flashing',[
  'Kick-out (diverter) flashing missing where the roof eave meets a sidewall. IRC R903.2.1 requires kick-out flashing that diverts water away from the wall.'+FIX]],
 ['Exterior penetrations',[
  'Gaps around exterior penetrations (vents, hose bibs, electrical, refrigerant lines) are not flashed or sealed. IRC R703.4 requires flashing or sealing at wall penetrations.'+FIX]]]],
['Foundation',[
 ['Foundation walls',[
  'Minor shrinkage cracks observed in the concrete foundation. These are common; recommend sealing and monitoring.',
  'Crack wider than 1/8 in. or with vertical displacement observed. Recommend evaluation by a structural engineer before drywall is installed.',
  'Honeycombing or voids in the poured foundation wall. Recommend evaluation and repair by the builder.']],
 ['Anchor bolts',[
  'Anchor bolts missing or spaced more than 6 ft apart, or not within 12 in. of each end of a sill plate section. IRC R403.1.6 requires 1/2 in. bolts at 6 ft maximum spacing with a bolt within 12 in. of each plate end.'+FIX,
  'Anchor bolt nut or washer missing or not tightened. IRC R403.1.6 requires a nut and washer on each bolt.'+FIX]],
 ['Sill plate',[
  'Sill plate on concrete does not appear to be preservative-treated or naturally durable wood. IRC R317.1 requires decay-resistant wood where framing rests on concrete or masonry in contact with the ground.'+FIX,
  'Sill sealer / gasket missing between the sill plate and foundation. Recommend installation for air sealing (IRC N1102.4.1.1, Table N1102.4.1.1).']],
 ['Damproofing & foundation drainage',[
  'Foundation damproofing or waterproofing not observed where below-grade walls enclose habitable or usable space. IRC R406.1 requires damproofing of foundation walls below grade.',
  'Foundation drain not observed. IRC R405.1 requires drains around foundations that enclose habitable or usable space below grade, except in well-drained soils.']],
 ['Crawlspace',[
  'Crawlspace vapor retarder missing, torn or not lapped. IRC R408.3 requires a continuous Class I vapor retarder with joints lapped 6 in. for unvented crawlspaces.'+FIX,
  'Debris and wood scraps left in the crawlspace. IRC R408.5 requires removal of debris prior to completion. Recommend cleanup by the builder.']]]],
['Floor Framing',[
 ['Joists & beams',[
  'Floor framing appeared properly sized, spaced and installed where visible.',
  'Cracked, split or damaged joist observed. Recommend evaluation and repair per the engineer or manufacturer.'+FIX]],
 ['Joist bearing',[
  'Joist end bearing appears less than required. IRC R502.6 requires at least 1-1/2 in. bearing on wood or metal and 3 in. on masonry or concrete.'+FIX]],
 ['Notching & boring of joists',[
  'Sawn lumber joist notched or bored beyond allowed limits. IRC R502.8.1 limits notches to 1/6 of the depth (not in the middle third of the span) and holes to 1/3 of the depth, at least 2 in. from the top and bottom edges.'+FIX,
  'Engineered I-joist or truss cut, notched or drilled outside the manufacturer\'s allowed zones. IRC R502.8.2 prohibits altering engineered wood products unless permitted by the manufacturer or a registered design professional.'+FIX]],
 ['Hangers & connectors',[
  'Joist hanger missing, not fully nailed or using the wrong fasteners. Hangers must be installed per the manufacturer\'s specifications (IRC R502.10 and R104.11).'+FIX,
  'Tail joist or header connection over 6 ft not supported by hangers. IRC R502.10 requires approved framing anchors or ledger strips.'+FIX]],
 ['Blocking & lateral restraint',[
  'Blocking or rim board missing at joist ends. IRC R502.7 requires joists to be restrained at their supports.'+FIX]],
 ['Subfloor',[
  'Subfloor sheathing has gaps, unsupported edges, damage or missing fasteners. IRC R503 and Table R602.3(1) set sheathing and fastening requirements.'+FIX,
  'Subfloor surface is wet or delaminated. Recommend drying and replacement of damaged panels before floor finishes.']]]],
['Wall Framing',[
 ['Studs',[
  'Wall framing appeared plumb, properly spaced and installed where visible.',
  'Bowed, twisted or split stud observed. Recommend replacement or correction to prevent drywall defects.',
  'Stud spacing exceeds the limits of IRC Table R602.3(5).'+FIX]],
 ['Notching & boring of studs',[
  'Bearing wall stud notched more than 25% of its width. IRC R602.6 limits notches in bearing studs to 25% (40% in non-bearing walls).'+FIX,
  'Bored hole in stud exceeds 60% of the stud width or is within 5/8 in. of the edge. IRC R602.6 limits bored holes (40% in bearing studs, up to 60% if the stud is doubled).'+FIX]],
 ['Top plates',[
  'Top plate cut or bored more than 50% of its width without a metal tie. IRC R602.6.1 requires a galvanized metal tie at least 0.054 in. thick and 1-1/2 in. wide, fastened across the opening.'+FIX,
  'Double top plate splices not offset by at least 24 in. IRC R602.3.2 requires end joints in double top plates to be offset 24 in.'+FIX]],
 ['Headers',[
  'Header missing, undersized or not supported by jack studs. IRC R602.7 and Tables R602.7(1) and (2) set header sizes and support.'+FIX,
  'Header appeared adequately sized and supported where visible.']],
 ['Wall bracing & sheathing',[
  'Wall sheathing has missing or overdriven fasteners. IRC Table R602.3(1) sets nailing for wall sheathing; overdriven nails reduce bracing capacity.'+FIX,
  'Braced wall panel appears to be missing or interrupted. IRC R602.10 requires braced wall lines; recommend verification against the approved plans.'+FIX]],
 ['Fasteners & connectors',[
  'Framing connection missing nails or using undersized fasteners compared to the fastening schedule in IRC Table R602.3(1).'+FIX,
  'Metal strap or hold-down shown on the plans not observed.'+FIX]]]],
['Roof & Attic Framing',[
 ['Trusses & rafters',[
  'Roof framing appeared installed as designed where visible.',
  'Truss member cut, notched, drilled or damaged. IRC R802.10.4 prohibits altering trusses without approval of a registered design professional.'+FIX,
  'Permanent truss bracing not installed per the truss design drawings. IRC R802.10.3 requires bracing per the truss design.'+FIX]],
 ['Ridge, rafter ties & ceiling joists',[
  'Rafters not aligned with the ridge board or ridge board undersized. IRC R802.3 requires rafters to frame opposite each other to a ridge board at least 1 in. nominal thick and as deep as the cut end of the rafter.'+FIX,
  'Rafter ties or ceiling joist connections missing or under-nailed. IRC R802.5.2 and Table R802.5.2 require rafter ties to resist outward thrust.'+FIX]],
 ['Uplift connectors',[
  'Hurricane ties or uplift connectors missing at truss or rafter bearing points where required. IRC R802.11 requires connections to resist wind uplift.'+FIX]],
 ['Roof sheathing',[
  'Roof sheathing has gaps, missing H-clips where required, or fasteners that missed framing (shiners). IRC R803 and Table R602.3(1) set sheathing requirements.'+FIX,
  'Light visible through roof sheathing at one or more locations. Recommend the builder verify the roof covering is watertight.']],
 ['Attic ventilation & baffles',[
  'Insulation baffles missing at eaves. IRC R806.3 requires at least 1 in. of airspace between insulation and roof sheathing at the vent.'+FIX,
  'Attic ventilation appears insufficient. IRC R806.2 requires net free ventilation area of 1/150 of the attic floor area (or 1/300 when conditions are met).']],
 ['Attic access',[
  'Attic access opening smaller than 22 in. by 30 in. or blocked. IRC R807.1 requires an access opening at least 22 by 30 in. with 30 in. of headroom above.'+FIX]]]],
['Fire Safety',[
 ['Fireblocking',[
  'Fireblocking missing at the ceiling or floor level in a concealed wall space. IRC R302.11 requires fireblocking at ceiling and floor levels and at 10 ft maximum intervals.'+FIX,
  'Openings around pipes, vents, ducts or wires at top or bottom plates not sealed with approved fireblocking material. IRC R302.11 item 4 requires these openings to be fireblocked.'+FIX,
  'Fireblocking missing at the soffit, drop ceiling or chase connecting to wall cavities. IRC R302.11 item 3 requires fireblocking between concealed vertical and horizontal spaces.'+FIX,
  'Fireblocking missing at stair stringers. IRC R302.11 item 3 requires fireblocking at the top and bottom of stringers.'+FIX]],
 ['Draftstopping',[
  'Draftstopping not observed in the floor/ceiling assembly over 1,000 sq ft with usable space above and below. IRC R302.12 requires draftstopping in these assemblies.'+FIX]],
 ['Garage separation',[
  'Penetrations in the house-to-garage wall or ceiling not sealed. IRC R302.5.3 requires penetrations to be protected with approved material.'+FIX,
  'Duct in the garage is not 26-gauge steel or has an opening into the garage. IRC R302.5.2 requires minimum 26-gauge steel ducts with no openings into the garage.'+FIX,
  'Reminder: IRC R302.6 requires 1/2 in. gypsum on the garage side of the house wall and 5/8 in. Type X gypsum on the garage ceiling where habitable rooms are above. Verify at drywall.']],
 ['Garage entry door',[
  'Door between the garage and house does not meet IRC R302.5.1 (solid wood or steel at least 1-3/8 in. thick, or 20-minute rated).'+FIX]],
 ['Under-stair space',[
  'Reminder: enclosed accessible space under stairs must have walls, underside and soffits protected with 1/2 in. gypsum board per IRC R302.7. Verify at drywall.']],
 ['Smoke & CO alarm locations',[
  'Smoke alarm box not observed in each bedroom, outside each sleeping area, or on each story. IRC R314.3 requires alarms in these locations, interconnected per R314.4.'+FIX,
  'Carbon monoxide alarm box not observed outside the sleeping areas. IRC R315 requires CO alarms where there is a fuel-fired appliance or an attached garage.'+FIX]]]],
['Stairs, Guards & Openings',[
 ['Stair geometry',[
  'Stair riser height exceeds 7-3/4 in. or tread depth is under 10 in. IRC R311.7.5 sets these limits.'+FIX,
  'Riser heights or tread depths vary by more than 3/8 in. within the flight. IRC R311.7.5 limits the variation to 3/8 in.'+FIX]],
 ['Stair width & headroom',[
  'Headroom over the stair is under 6 ft 8 in. IRC R311.7.2 requires at least 6 ft 8 in. measured from the nosing line.'+FIX,
  'Stair width appears under 36 in. IRC R311.7.1 requires at least 36 in. clear above the handrail height.'+FIX]],
 ['Handrail & guard blocking',[
  'Blocking for the handrail not installed. IRC R311.7.8 requires a handrail on at least one side of each flight with four or more risers, 34 to 38 in. high.'+FIX,
  'Guard framing at an open side more than 30 in. above the floor below appears inadequate. IRC R312.1 requires guards at least 36 in. high with openings that will not pass a 4 in. sphere.'+FIX]],
 ['Emergency escape openings',[
  'Bedroom or basement window does not appear to meet emergency escape requirements. IRC R310.2 requires 5.7 sq ft net clear opening (5.0 sq ft at grade floor), at least 24 in. high and 20 in. wide, with a sill no higher than 44 in.'+FIX]],
 ['Window fall protection',[
  'Window sill is less than 24 in. above the finished floor where the opening is more than 72 in. above grade. IRC R312.2 requires fall protection or an opening control device.'+FIX]],
 ['Safety glazing',[
  'Glass in a hazardous location does not show a safety glazing label. IRC R308.4 requires safety glazing next to doors, at tubs and showers, near stairs and in large low panes.'+FIX]]]],
['Plumbing Rough-In',[
 ['DWV test',[
  'Drain, waste and vent piping was under test at the time of inspection.',
  'No test observed on the drain, waste and vent system. IRC P2503.5.1 requires a water test (10 ft head) or air test (5 psi) for 15 minutes. Recommend the builder provide test documentation.',
  'Water level dropped or leak observed during the DWV test.'+FIX]],
 ['Water supply test',[
  'Water supply piping was pressurized at the time of inspection with no leaks observed.',
  'No pressure test observed on the water supply piping. IRC P2503.7 requires testing at not less than the working pressure. Recommend the builder provide test documentation.']],
 ['Pipe protection plates',[
  'Pipe passes through framing less than 1-1/2 in. from the edge without a steel protection plate. IRC P2603.2.1 requires shield plates at least 0.0575 in. thick (16 ga) extending 2 in. beyond the member.'+FIX]],
 ['Pipe support',[
  'Piping not supported at the intervals in IRC Table P2605.1 (e.g. PEX every 32 in. horizontally).'+FIX,
  'Pipe in contact with framing or other materials that may cause noise or abrasion. Recommend isolation.']],
 ['Venting',[
  'Fixture does not appear to be vented, or trap-to-vent distance exceeds IRC Table P3105.1.'+FIX,
  'Air admittance valve is not accessible or not at least 4 in. above the horizontal branch it serves. IRC P3114 requires AAVs to be accessible and installed per their listing.'+FIX]],
 ['Cleanouts',[
  'Cleanout not observed at the base of a stack or at a required change of direction. IRC P3005.2 requires accessible cleanouts.'+FIX]],
 ['Fixture rough-in & clearances',[
  'Toilet rough-in is less than 15 in. from the center to a side wall or obstruction. IRC R307.1 requires 15 in. to the side and 21 in. clear in front.'+FIX,
  'Shower is smaller than 30 in. in its smallest dimension or 900 sq in. in area. IRC P2708.1 sets these minimums.'+FIX]],
 ['Tub & shower valves',[
  'Shower or tub-shower valve does not appear to be a pressure-balance, thermostatic or combination type. IRC P2708.4 requires these valves, limited to 120°F.'+FIX]],
 ['Tub access panel',[
  'Access to the tub slip-joint drain connection not provided. IRC P2704.1 requires an access opening for slip joints.'+FIX]],
 ['Water heater location',[
  'Water heater is located where a leak would cause damage but no drain pan is planned. IRC P2801.6 requires a pan with a drain to an approved location.'+FIX]],
 ['Gas piping',[
  'Gas piping was under pressure test at the time of inspection with no pressure drop observed.',
  'No pressure test observed on the gas piping. IRC G2417.4 requires a test at 1.5 times working pressure, not less than 3 psig, for at least 10 minutes.',
  'Gas piping passing through framing near the edge without a protective shield plate. IRC G2415.7 requires protection from nails and screws.'+FIX]]]],
['Electrical Rough-In',[
 ['Panel location & clearance',[
  'Panel location lacks the required working space. IRC E3405 requires 30 in. wide, 36 in. deep and 6.5 ft high clear space in front of the panel.'+FIX,
  'Panel located in a clothes closet or bathroom. IRC E3405 prohibits these locations.'+FIX]],
 ['Cable protection',[
  'Cable in a bored hole less than 1-1/4 in. from the face of the framing without a steel plate. IRC E3802.3.1 requires a steel plate at least 1/16 in. thick.'+FIX,
  'Cable run along the face of framing or in a notch without protection.'+FIX]],
 ['Cable support',[
  'Nonmetallic cable not secured within 12 in. of a box or at intervals over 4-1/2 ft. IRC Table E3802.1 sets support requirements.'+FIX,
  'Staples overdriven or cable damaged at staple points.'+FIX]],
 ['Boxes & box fill',[
  'Box appears overfilled for its volume. IRC E3905.12 sets box fill limits.'+FIX,
  'Box not set flush with the finished wall surface. IRC E3906.5 requires boxes in combustible walls to be flush with the finished surface.'+FIX,
  'Less than 6 in. of free conductor at the box. Recommend correction so devices can be installed properly.'+FIX]],
 ['Receptacle locations',[
  'Wall space exceeds the spacing allowed between receptacles. IRC E3901.2.2 requires no point along the floor line to be more than 6 ft from a receptacle.'+FIX,
  'Countertop receptacle spacing exceeds 4 ft between receptacles or a countertop space 12 in. or wider has none. IRC E3901.4 sets kitchen countertop requirements.'+FIX,
  'Bathroom receptacle not within 36 in. of the basin. IRC E3901.6 requires one.'+FIX]],
 ['GFCI & AFCI protection',[
  'Verify at trim-out that receptacles in bathrooms, garages, outdoors, kitchens, laundry areas and unfinished basements have GFCI protection per IRC E3902.',
  'Verify at trim-out that AFCI protection is provided for circuits required by IRC E3902 and local amendments.']],
 ['Recessed lights',[
  'Recessed light in contact with insulation is not IC-rated, or is not airtight-rated in the thermal envelope. IRC E4004.9 and N1102.4.5 require IC-rated, airtight fixtures.'+FIX]],
 ['Grounding & bonding',[
  'Grounding electrode conductor or concrete-encased electrode (Ufer) connection not observed. IRC E3608 requires a grounding electrode system.',
  'Bonding of metal water or gas piping not observed. IRC E3609 requires bonding.']]]],
['HVAC Rough-In',[
 ['Duct sealing',[
  'Duct joints and seams not sealed with mastic, listed tape or approved methods. IRC M1601.4.1 requires all joints and seams to be sealed.'+FIX]],
 ['Duct installation & support',[
  'Flex duct kinked, crushed, sagging or with excessive length. Recommend correction per the manufacturer and IRC M1601.4.'+FIX,
  'Duct boot not fastened to the floor or ceiling opening.'+FIX]],
 ['Bath exhaust',[
  'Bathroom exhaust fan duct not run to the outdoors, or terminates in the attic or soffit vent area. IRC M1501.1 requires exhaust to discharge to the outdoors.'+FIX,
  'Exhaust fan appears undersized. IRC M1505.4.4 requires 50 cfm intermittent or 20 cfm continuous.']],
 ['Range hood',[
  'Range hood duct is not smooth single-wall metal or does not terminate outdoors. IRC M1503.1 requires these.'+FIX]],
 ['Dryer exhaust',[
  'Dryer exhaust duct is not 4 in. smooth rigid metal or has screws protruding into the duct. IRC M1502.4 requires rigid metal duct with no fasteners extending more than 1/8 in. into the duct.'+FIX,
  'Dryer duct length appears to exceed the maximum allowed by IRC M1502.4.5 (35 ft minus fitting allowances) without a listed booster or manufacturer approval.'+FIX]],
 ['Return air',[
  'Return air taken from a prohibited location (bathroom, kitchen, garage, mechanical room with fuel-burning appliance). IRC M1602.2 prohibits these sources.'+FIX,
  'Building cavity used as a return without being sealed. IRC M1601.1.1 requires cavities used as ducts to be sealed.'+FIX]],
 ['Equipment access & clearances',[
  'Access to equipment appears inadequate. IRC M1305 requires access and working space for appliances (e.g. 30 in. by 30 in. in front of the control side).'+FIX]],
 ['Venting & condensate',[
  'Gas appliance vent has inadequate clearance to combustibles per its listing. IRC G2427 requires installation per the listing.'+FIX,
  'Condensate drain line routing or termination not observed. IRC M1411.3 requires condensate disposal to an approved location.']]]],
['Insulation & Air Sealing',[
 ['Air barrier continuity',[
  'Air barrier not continuous at one or more locations. IRC N1102.4.1.1 and Table N1102.4.1.1 require a continuous air barrier around the thermal envelope.'+FIX,
  'Gaps at top plates, bottom plates or rough openings not sealed. Recommend sealing per Table N1102.4.1.1.'+FIX]],
 ['Rim & band joists',[
  'Rim or band joist not insulated and air sealed. Table N1102.4.1.1 requires both.'+FIX]],
 ['Tubs & showers on exterior walls',[
  'No air barrier between the tub or shower and the exterior wall insulation. Table N1102.4.1.1 requires an air barrier separating them.'+FIX]],
 ['Penetrations & electrical boxes',[
  'Penetrations through the thermal envelope (wiring, plumbing, vents) not sealed. Table N1102.4.1.1 requires sealing.'+FIX,
  'Electrical boxes on exterior walls not sealed to the drywall or air barrier.'+FIX]],
 ['Insulation installation',[
  'Insulation appeared installed with full coverage and proper fit where visible.',
  'Batt insulation compressed, gapped, misaligned or not cut around wiring and piping. Table N1102.4.1.1 requires insulation to fill cavities without voids.'+FIX,
  'Insulation R-value markings not visible or not as specified. IRC N1101.10 requires R-value identification.'+FIX,
  'Corners and headers on exterior walls not insulated where required. Table N1102.4.1.1 requires corners and headers to be insulated.'+FIX]],
 ['Ducts outside conditioned space',[
  'Supply ducts in the attic or other unconditioned space not insulated to the required R-value. IRC N1103.3.1 requires R-8 for supply ducts in attics (3 in. diameter and larger).'+FIX]],
 ['Attic hatch',[
  'Attic access hatch not insulated or weatherstripped. IRC N1102.2.4 requires it to be insulated to the level of the surrounding surface and weatherstripped.']]]],
['Moisture & General Conditions',[
 ['Framing moisture',[
  'Elevated moisture readings in framing at one or more locations. Recommend drying to 19% moisture content or less before insulation and drywall are installed.',
  'Framing appeared dry at the time of inspection.']],
 ['Mold & staining',[
  'Microbial growth (possible mold) observed on framing or sheathing. Recommend cleaning or replacement before drywall is installed.']],
 ['Tub & shower backer',[
  'Reminder: tile backer in tub and shower areas must be cement, fiber-cement, glass-mat gypsum or fiber-reinforced gypsum backer. IRC R702.4.2 does not allow regular gypsum board or water-resistant (green) board as a tile backer in these areas. Verify at installation.']],
 ['Debris & workmanship',[
  'Construction debris in wall or floor cavities. Recommend removal before drywall is installed.',
  'Items shown on the approved plans could not be verified. Recommend the builder confirm before drywall is installed.']]]]
];
/* Radon test (Jacob 2026-12-21): opens as the Radon screen (12b-radon.js). No sections: page 2 comes from the monitor's PDF and the tap buttons. */
function makeRadonTemplate(){return {id:'tpl-radon',name:'Radon Test',updatedAt:Date.now(),sections:[],
  design:{radon:true,coverOn:true,cvTitle:'RADON Inspection',cv:[{k:'logo',on:true,align:'center',size:'M',gap:'0'},{k:'title',on:true,align:'center',size:'M',gap:'S'},{k:'date',on:true,align:'center',size:'M',gap:'S'},{k:'address',on:true,align:'center',size:'S',gap:'S'},{k:'client',on:true,align:'center',size:'M',gap:'S'},{k:'photo',on:true,align:'center',size:'L',gap:'S'}],
    ovOn:false,summary:false,newPage:true,unrated:true,rnTitle:'Radon Test Results',flow:['radon','docs','agree','overview','summary']}}}
/* Septic inspection, laid out like the company's modified hydraulic load septic test report: one table of questions and answers.
   Answers are comments (tap to pick). Highlighted ones are the things to note. */
function makeSepticTemplate(){const C=(t,o={})=>({t,...o}),Y={hl:'yellow'},R={color:'red',hl:'yellow'},it=(name,c)=>({id:uid(),name,comments:c});
  return {id:'tpl-septic',name:'Septic Inspection',updatedAt:Date.now(),
    design:{coverOn:false,ovOn:true,ovTitle:'Septic Inspection: Modified Hydraulic Load Septic Test and Visual Examination Report',ovIntro:false,ovProp:true,ovRate:false,summary:false,newPage:false,cmtColor:'#0000FF',unrated:true,flow:['overview','sec:Septic System','docs','agree','summary']},
    sections:[{id:uid(),name:'Septic System',table:true,items:[
      it('Type of System',['Conventional','Mound','Aerobic','Sand filter','Chamber system','Holding tank'].map(t=>C(t))),
      it('House',['Single Family','Duplex','Manufactured home','Multi-family'].map(t=>C(t))),
      it('Bedrooms',['One','Two','Three','Four','Five','Six'].map(t=>C(t))),
      it('Ground Cover',['Dry','Damp','Wet','Saturated','Snow covered','Frozen'].map(t=>C(t))),
      it('Visible riser',[C('The tank had risers over the inlet and outlet.'),C('The tank did not have a riser. The inlet side was dug up. We recommend having risers over the inlet, outlet, and over the D-box.',Y),C('The tank did not have a riser. The tank was dug up to gain access. We recommend having risers over the inlet, outlet, and over the D-box.',Y)]),
      it('Time Water was Ran',['Water was ran for 30 Minutes','Water was ran for 45 Minutes','Water was ran for 60 Minutes'].map(t=>C(t))),
      it('Septic Tank Location',['East Side Of Home','West Side Of Home','North Side Of Home','South Side Of Home','Front Yard','Back Yard'].map(t=>C(t))),
      it('Location Ran',['Bathroom Sink, Bathtub, and Kitchen Sink','Bathroom Sink, Shower, and Kitchen Sink','Bathtub and Kitchen Sink','Laundry and Kitchen Sink','Outside hose bib'].map(t=>C(t))),
      it('Rain',['In the last 72 hours: Yes. In the next 72 hours: Yes','In the last 72 hours: Yes. In the next 72 hours: No','In the last 72 hours: No. In the next 72 hours: Yes','In the last 72 hours: No. In the next 72 hours: No'].map(t=>C(t))),
      it('Leach Field',[C('No evidence of any water leaching to the ground or evidence of malfunction.'),C('Water was found leaching to the ground surface over the leach field. Recommend evaluation by a licensed septic contractor.',R),C('Soft or saturated soil was noted over the leach field. Recommend monitoring and evaluation by a licensed septic contractor.',Y)]),
      it('Septic Alarm',[C('N/A'),C('Alarm present and functional.'),C('Alarm present but did not function. Recommend repair.',R)]),
      it('Electrical',[C('N/A'),C('Electrical to the system appeared functional.'),C('Electrical issues were noted. Recommend evaluation by a licensed electrician.',R)]),
      it('Pump',[C('N/A'),C('The pump operated during the test.'),C('The pump did not operate during the test. Recommend evaluation by a licensed septic contractor.',R)]),
      it('Well',['The well was located in the Front yard - Greater than 50 feet away','The well was located in the Back yard - Greater than 50 feet away','The well was located in the Side yard - Greater than 50 feet away','No well. The home is on city water.'].map(t=>C(t)).concat([C('The well was located less than 50 feet from the septic system.',R)])),
      it('Items to Note',[C('The septic tank needs to be pumped. Very stuck scum/sludge layer. This could cause the system to backup.',Y),C('County has record of a repair being made. That record will be attached to the email.'),C('No county records were found for this system.'),C('Roots were noted in the tank. Recommend removal by a licensed septic contractor.',Y)]),
      it('System Condition',[C('Based on all the factors that we used, including but not limited to; tracer dye, visual examination of various components and field observations of conditions before and after the test and due to water not backing up from septic tank into the inlet pipe, we determined the system to:',{color:'#000000',sz:'S'}),
        C('The tank should be pumped as part of any transaction to ensure the tank is empty and free from any damage.',{b:true,sz:'L'}),
        C('Operated normally on the day of the inspection - Maintenance is needed.',{b:true,hl:'yellow'}),
        C('Operated normally on the day of the inspection.',{b:true}),
        C('Did not operate normally on the day of the inspection. Recommend evaluation and repair by a licensed septic contractor.',{b:true,color:'red',hl:'yellow'})])]}]}}
/* WDI (wood destroying insect) inspection, Jacob 2026-12-20. Items follow the NPMA-33 sections; it.npma says which box of the form an item fills
   (see NPMA33 below). The app ships no copy of the NPMA-33 itself (NPMA copyright): it prints the answers onto the owner's own copy of the form. */
const WDI_PESTS=['Subterranean termites','Drywood termites','Formosan termites','Carpenter ants','Carpenter bees','Powderpost beetles','Old house borers','Other wood-boring beetles'];
const WDI_AREAS=['Basement','Crawlspace','Main level','Attic','Garage','Exterior','Porch','Addition','Deck','Sill plate','Floor joists','Rim joist','Subfloor','Wall framing','Door/window trim','Fascia/soffit','Siding'];
const WDI_OBS=['Fixed ceiling','Suspended ceiling','Fixed wall covering','Floor covering','Insulation','Cabinets or shelving','Stored items','Furnishings','Appliances','No access or entry','Limited access','No access beneath','Only visual access','Cluttered condition','Standing water','Dense vegetation','Exterior siding','Window well covers','Wood pile','Snow','Unsafe conditions','Rigid foam board','Synthetic stucco','Duct work, wiring and/or plumbing','Spray foam insulation','Equipment'];
const WDI_OBS_AREAS=['Basement','Crawlspace','Main Level','Attic','Garage','Exterior','Porch','Addition','Other'];
const obsOpt=(t,k)=>(k+1)+' '+t; /* "7 Stored items": the number is the NPMA-33 obstruction key */
/* Jacob's usual obstructions (his NPMA-33, 2026-12-21); new inspections start with these ticked (ti.defMat), changed per house */
const WDI_OBS_DEF={Basement:[1,3,4,24],Crawlspace:[5,11,24],'Main Level':[1,3,4,6,8,9],Attic:[5,11],Garage:[1,3,7],Exterior:[17]};
const wdiDefMat=a=>(WDI_OBS_DEF[a]||[]).map(n=>obsOpt(WDI_OBS[n-1],n-1));
function makeWdiTemplate(){const C=(t,o={})=>({t,...o}),R={color:'red'},it=(name,npma,o={})=>({id:uid(),name,npma,comments:[],...o});
  const where=()=>[{id:'where',name:'Where',opts:[...WDI_AREAS]}];
  return {id:'tpl-wdi',name:'WDI Inspection (NPMA-33)',updatedAt:Date.now(),
    design:{coverOn:false,ovOn:true,ovTitle:'Wood Destroying Insect Inspection',ovIntro:false,ovProp:true,ovRate:false,summary:false,newPage:false,unrated:false},
    sections:[
     {id:uid(),name:'General Information',items:[
       it('Structure(s) inspected','struct',{mats:['House','Garage','Detached Garage','Shed'],matName:'Structures',comments:[]})]},
     {id:uid(),name:'Inspection Findings',items:[
       it('A. No visible evidence','A',{comments:[C('No visible evidence of wood destroying insects was observed.',{def:false})]}),
       it('B1. Live insects','B1',{mats:[...WDI_PESTS],matName:'Insect',mrows:where(),comments:[
         C('Live [subterranean termites|carpenter ants|carpenter bees|powderpost beetles] were observed in the [basement|crawlspace|garage|attic|exterior|main level].',R),
         C('Live subterranean termites were observed in active shelter tubes on the [foundation wall|sill plate|floor joists|rim joist|pier].',R),
         C('Live carpenter ants were observed trailing into the structure at the [eave|siding|window|door|deck].',R)]}),
       it('B2. Dead insects, parts, frass, shelter tubes, exit holes or staining','B2',{mats:[...WDI_PESTS],matName:'Insect',mrows:where(),comments:[
         C('Inactive subterranean termite shelter tubes were observed on the [foundation wall|sill plate|floor joists|rim joist|pier] in the [basement|crawlspace|garage].',R),
         C('Termite swarmer wings were observed in the [basement|crawlspace|garage|main level].',R),
         C('Frass (wood powder) was observed below wood members in the [basement|crawlspace|attic|garage].',R),
         C('Exit holes consistent with wood-boring beetles were observed in the [floor joists|subfloor|sill plate|trim] in the [basement|crawlspace|attic].',R),
         C('Carpenter bee entry holes and staining were observed at the [fascia|soffit|deck|porch|trim].',R),
         C('Dead carpenter ants were observed in the [basement|attic|main level|garage].',R)]}),
       it('B3. Visible damage','B3',{mats:[...WDI_PESTS],matName:'Insect',mrows:where(),comments:[
         C('Visible damage consistent with subterranean termites was observed in the [sill plate|floor joists|rim joist|subfloor|trim] in the [basement|crawlspace|garage].',R),
         C('Visible damage consistent with carpenter bees was observed at the [fascia|soffit|deck|porch|trim].',R),
         C('Visible damage consistent with wood-boring beetles was observed in the [floor joists|subfloor|sill plate] in the [basement|crawlspace|attic].',R),
         C('The extent of the damage was not determined. This is not a structural damage report. Recommend evaluation by a qualified contractor.')]}),
       it('Evidence of previous treatment','prev',{comments:[
         C('Evidence of previous treatment was observed: drill holes in the [garage slab|basement floor|porch slab|foundation].'),
         C('Termite bait stations were observed around the exterior of the house.'),
         C('Documentation of previous treatment was provided.'),
         C('No evidence of previous treatment was observed. The owner or seller should be asked about any previous treatment.')]})]},
     {id:uid(),name:'Recommendations',items:[
       it('No treatment recommended','R0',{comments:[C('No treatment recommended.',{def:false}),
         C('No treatment recommended: evidence of a previous infestation was observed, and documentation of previous treatment was provided.'),
         C('No treatment recommended: the structure is under a current termite service agreement.')]}),
       it('Treatment recommended for','R1',{mats:['Subterranean termites','Drywood termites','Formosan termites','Carpenter ants','Carpenter bees','Reinfesting wood-boring beetles'],matName:'Treat for',comments:[
         C('Treatment is recommended by a licensed pest control company.'),
         C('Treatment is recommended unless there is a current bait system service agreement in effect.'),
         C('Treatment is recommended unless documentation of previous treatment can be provided.')]})]},
     {id:uid(),name:'Obstructions & Inaccessible Areas',items:WDI_OBS_AREAS.map(a=>it(a,'O:'+a,{mats:WDI_OBS.map(obsOpt),defMat:wdiDefMat(a),matName:'Obstructions',comments:[C('Not present.'),C('No obstructions.')]}))},
     {id:uid(),name:'Additional Comments & Attachments',items:[
       it('Conditions that attract insects','V',{comments:[
         C('Wood-to-soil contact was observed at the [deck|porch|siding|steps|fence]. Recommend at least 6 in. of clearance.'),
         C('Moisture or wet wood was observed in the [basement|crawlspace|garage]. Moisture attracts wood destroying insects.'),
         C('Firewood or lumber was stored against the house. Recommend storing it away from the house and off the ground.'),
         C('Mulch or soil was in contact with the siding. Recommend keeping it below the siding and away from the foundation.'),
         C('Gutters or downspouts discharge next to the foundation. Recommend extending them away from the house.'),
         C('Trees or shrubs touch the house. Recommend trimming them back.'),
         C('Stumps or buried wood were observed near the house.')]}),
       it('Additional comments','V',{comments:[
         C('This inspection was limited to visible and readily accessible areas on the date of the inspection.'),
         C('The house was occupied and furnished, which limited the inspection.'),
         C('Termite service agreement with [company name] expires on [date]. Ask the owner for a copy.')]}),
       it('Attachments','att',{mats:['Photos','Graph or diagram','WDO attachment','Continuation page','Service agreement','Treatment records'],matName:'Attached',comments:[]})]}].map(x=>({...x,locs:[]}))}}
function makePreDrywallTemplate(){
  return {id:'tpl-predrywall',name:'Pre-Drywall Inspection',updatedAt:Date.now(),
    sections:PD.map(([n,items])=>({id:uid(),name:n,links:pdLinks(n),items:items.map(([i,c])=>({id:uid(),name:i,comments:[...c,...PD_GEN],mats:MATS[i]?[...MATS[i]]:undefined}))}))};
}
/* Building code links: 2020 Indiana Residential Code (2018 IRC numbering) on ICC's free online library */
const CODE_BASE='https://codes.iccsafe.org/content/INRC2020P1/';
const CODE_CH={3:'Building Planning',4:'Foundations',5:'Floors',6:'Wall Construction',7:'Wall Covering',8:'Roof-Ceiling Construction',9:'Roof Assemblies',
 11:'Energy Efficiency',13:'General Mechanical System Requirements',14:'Heating and Cooling Equipment and Appliances',15:'Exhaust Systems',16:'Duct Systems',
 24:'Fuel Gas',27:'Plumbing Fixtures',28:'Water Heaters',29:'Water Supply and Distribution',30:'Sanitary Drainage',31:'Vents',
 34:'General Requirements',36:'Services',38:'Wiring Methods',39:'Power and Lighting Distribution',40:'Devices and Luminaires'};
const chURL=n=>CODE_BASE+'chapter-'+n+'-'+(n===11?'re-energy-efficiency':CODE_CH[n].toLowerCase().replace(/[^a-z0-9]+/g,'-'));
const chLink=n=>({t:`Ch. ${n} ${CODE_CH[n]}`,u:chURL(n)});
/* Chapter of a cited section: R602.3 → 6, R1005 → 10, P2903.6 → 29, E3902 → 39, M1502 → 15, G2415 → 24, N1102 → 11 */
const codeChapter=c=>{const m=/^([RNMGPE])(\d{3,4})/.exec(c);if(!m)return 0;return m[2].length===3?+m[2][0]:+m[2].slice(0,2)};
const citedCodes=it=>[...new Set((it.comments||[]).concat(it.picked||[]).flatMap(c=>(String((c&&(c.t||c.text))||c).match(/\b[RNMGPE]\d{3,4}(?:\.\d+)*(?:\(\d+\))?/g)||[])))];
const PD_LINKS={'Site & Exterior Envelope':[4,7],'Foundation':[4],'Floor Framing':[5],'Wall Framing':[6],'Roof & Attic Framing':[8],'Fire Safety':[3],
 'Stairs, Guards & Openings':[3],'Plumbing Rough-In':[27,28,29,30,31,24],'Electrical Rough-In':[34,38,39,40],'HVAC Rough-In':[13,14,15,16],
 'Insulation & Air Sealing':[11],'Moisture & General Conditions':[3,7]};
const pdLinks=name=>(PD_LINKS[name]||[]).map(chLink);
/* Section code links: from the section itself, else from the template snapshot this inspection was started from */
const secLinks=s=>s.links||((S.insp&&S.insp.library||[]).find(x=>x.name===baseName(s))||{}).links||(S.insp&&/pre-?drywall/i.test(S.insp.templateName||'')?pdLinks(baseName(s)):[]);
const linkA=(l,txt)=>`<a class="codelink" href="${esc(l.u)}" target="_blank" rel="noopener">${esc(txt||l.t||l.u)} &#8599;</a>`;
/* New inspection item from a template item */
/* Default comment (c.def, set in the template): pre-selected on new inspections and removed (auto) when another comment is picked.
   Jacob 2026-12-15: one default per row (e.g. Roof Visibility and its "Inspected from" row each have their own). cRow = the row a comment sits under ('' = other comments);
   picking a comment only drops the default of its own row. */
function cRow(it,c){const k=c&&c.mg&&mgKeys(it).includes(c.mg)?c.mg:'';return k?k.split('|')[0]:''}
/* Default per option (Jacob 2026-12-22): each choice under "Under:" can have its own ★ (Underground, Overhead service, any type). cSlot = where a comment is filed.
   A default filed under one option is picked only while that option is; one filed under "any" (or under no row) is picked whatever the option. */
const cSlot=(it,c)=>c&&c.mg&&mgKeys(it).includes(c.mg)?c.mg:'';
const slotAll=k=>!k||mgVal0(k)==='*';
/* A default with data plate words ({serial}...) waits until the plate is read (11c), so it never prints with the brackets */
const slotDefs=(it,keep)=>{const seen=new Set();return (it.comments||[]).map(cm).filter(c=>{if(!c.def||!c.t||hasPlate(c.t))return false;const k=cSlot(it,c);if(seen.has(k)||!keep(k))return false;seen.add(k);return true})};
/* Is template comment c the one behind pick p? Two options can have the same words ("No visible damage"): then "Under:" tells them apart,
   except for a default that stands for both picked options of its row at once (it prints once). */
const pkIs=(it,p,c)=>(p.text===c.t||p.src===c.t)&&(!p.mg||(p.mg||'')===(c.mg||'')||(!!p.auto&&!!c.def&&!!c.mg&&mgOn(it,c.mg)&&cRow(it,p)===cRow(it,c))||!(it.comments||[]).some(x=>{x=cm(x);return x.t===c.t&&x.mg===p.mg}));
const autoPk=(c,sec,it)=>{const t=sec?fillRoom(c.t,sec,it,c.mg):c.t;return {id:uid(),text:t,...(t!==c.t?{src:c.t}:{}),...sty(c),...(c.label?{label:c.label}:{}),...(c.mg?{mg:c.mg}:{}),auto:true}};
/* Something other than a default was picked in this row, so its defaults stay out */
const rowBusy=(it,row)=>{const D=slotDefs(it,()=>true);return (it.picked||[]).some(p=>!p.auto&&!p.plate&&cRow(it,p)===row&&!D.some(c=>pkIs(it,p,c)))};
/* Options tapped on or off: take optSnap(it) before the change, call optSync(it,was) after it. Only the rows that changed are touched,
   so a default he removed by hand doesn't come back. Turning an option off takes its own ★ default away, also one he had ticked by hand (Jacob 2026-12-27);
   a comment ticked by hand while its option is off stays, and so does one whose words he edited. offDef = the default of a just turned-off option behind pick p
   (older picks don't say their option; with the same words under "any" too, they stay). */
const optSnap=it=>new Set(mgKeys(it).filter(k=>!slotAll(k)&&mgOn(it,k)));
function optSync(it,was){if(S.insp&&S.insp.kind==='reinsp')return;const now=optSnap(it),ro=k=>k.split('|')[0],rows=new Set([...[...was].filter(k=>!now.has(k)),...[...now].filter(k=>!was.has(k))].map(ro));if(!rows.size)return;
  const D=slotDefs(it,k=>now.has(k)&&rows.has(ro(k))),same=(p,c)=>(p.text===c.t||p.src===c.t)&&p.mg&&ro(p.mg)===ro(c.mg);
  const L=(it.comments||[]).map(cm),offDef=p=>{const W=L.filter(c=>p.text===c.t||p.src===c.t);if(p.plate||(!p.mg&&W.some(c=>slotAll(cSlot(it,c)))))return null;
    return W.find(c=>c.def&&was.has(c.mg)&&!now.has(c.mg)&&(!p.mg||p.mg===c.mg))};
  it.picked=(it.picked||[]).flatMap(p=>{if(p.ed)return [p];const o=offDef(p);if(!o&&(!p.auto||slotAll(p.mg)||!rows.has(ro(p.mg))||now.has(p.mg)))return [p];
    const q=o?{...p,mg:o.mg}:p,c=D.find(c=>same(q,c));return c?[{...p,mg:c.mg}]:[]});
  for(const c of D)if(!was.has(c.mg)&&!rowBusy(it,ro(c.mg))&&!naOn(it,ro(c.mg))&&!it.picked.some(p=>same(p,c)))it.picked.push(autoPk(c,secOfItem(it),it));
  roSync(it,new Set([...was].map(ro)),rows)}
/* Fill-ins (Jacob 2026-12-14): a comment can hold tap-pick choices like [bricks|stones|tiles] and {room} (the room's name).
   Tapping one asks for each choice (one tap per blank) and fills {room} from the section, so one comment replaces a group of look-alikes. */
const FILL_RE=/\[([^\[\]|]+(?:\|[^\[\]|]+)+)\]/g;
const hasChoice=t=>/\[[^\[\]|]+(?:\|[^\[\]|]+)+\]/.test(t||'');
const roomWord=s=>{const r=String((s&&s.name)||'room').replace(/^Unit \w+ - /,'').toLowerCase();return s&&s.unit?`Unit ${s.unit} ${r}`:r};
/* {item} and {row} (Jacob 2026-12-28: "front porch and back porch, the same comments except print front or back porch"): the item's name and the name of the row the
   comment sits under (the item's, when it is under no row or the row has no name). Small letters inside a sentence, but short all-capital words (GFCI, HVAC) stay. */
const lowName=n=>{n=String(n||'').trim();const caps=!/[a-z]/.test(n)&&/\s/.test(n);return n.split(/(\s+)/).map(w=>!caps&&w.length<6&&(w.match(/[A-Z]/g)||[]).length>1&&!/[a-z]/.test(w)?w:w.toLowerCase()).join('')};
const itemWord=it=>lowName(it&&it.name)||'item';
const rowWord=(it,mg)=>{const id=cRow(it,{mg}),r=id==='m'?matName(it):id?(mrowsOf(it).find(x=>x.id===id)||{}).name:'';return lowName(r)||itemWord(it)};
const NAME_RE=/\{(room|item|row)\}/g,hasNames=t=>/\{(room|item|row)\}/.test(t||'');
/* Fills in the names, with a capital at the start of a sentence. it, mg = the item and the row; without an item {item} and {row} stay, and so does {room} when s is null */
const fillRoom=(t,s,it,mg)=>String(t||'').replace(NAME_RE,(m,k,at,all)=>{const r=k==='room'?s===null?m:roomWord(s):!it?m:k==='item'?itemWord(it):rowWord(it,mg);return /(^|[.!?]\s)\s*$/.test(all.slice(0,at))?r.charAt(0).toUpperCase()+r.slice(1):r});
/* Default comments of new items: fill in the names and remember the template's words */
const fillPicks=(it,s)=>{for(const p of it.picked||[])if(hasNames(p.text)){p.src=p.src||p.text;p.text=fillRoom(p.src,s,it,p.mg)}return it};
/* A section, item or row got a new name (Bedroom -> Bedroom 1 when a second one is added, or renamed by hand): picked comments with its name follow it.
   change() does the renaming. Only the name changes, so words picked from [a|b] and hand edits stay (Jacob 2026-12-22). Typed comments are left alone.
   Another name that holds the same word ("front porch" in the section Porch) is not touched. */
function reName(s,items,change){const W=(it,p)=>({room:roomWord(s),item:itemWord(it),row:rowWord(it,p.mg)}),L=[];
  for(const it of items)for(const p of it.picked||[])if(hasNames(p.src))L.push([it,p,fillRoom(p.src,s,it,p.mg),W(it,p)]);
  change();
  const E=x=>x.replace(/[.*+?^${}()|[\]\\]/g,'\\$&');
  for(const [it,p,was,o] of L){if(p.text===was){p.text=fillRoom(p.src,s,it,p.mg);continue}
    const n=W(it,p),used=[...new Set([...p.src.matchAll(NAME_RE)].map(m=>m[1]))],to=new Map();for(const k of used)if(!to.has(o[k].toLowerCase()))to.set(o[k].toLowerCase(),n[k]);
    if(![...to].some(([a,b])=>a!==b.toLowerCase()))continue;
    const re=new RegExp('(?<!\\w)(?:'+[...to.keys()].sort((a,b)=>b.length-a.length).map(E).join('|')+')(?!\\w|\\s*\\d)','gi');
    p.text=p.text.replace(re,m=>{const w=to.get(m.toLowerCase());if(w.toLowerCase()===m.toLowerCase())return m;return /^[A-Z]/.test(m)?w.charAt(0).toUpperCase()+w.slice(1):w})}}
const renameSec=(s,name)=>reName(s,s.items||[],()=>{s.name=name});
const cmtShow=t=>String(t||'').replace(FILL_RE,(m,g)=>'['+g.split('|').join(' / ')+']').replace(NAME_RE,'[$1]').replace(PW_RE,(m,w)=>'['+PW.find(x=>x[0]===w.toLowerCase())[2].replace(/ \(.*/,'').toLowerCase()+']');
async function fillAsk(t,sec,it,mg){t=fillRoom(t,sec,it,mg);if(hasPlate(t)){t=await plateAsk(t,it);if(t===null)return null}return pickAsk(t)}
function pickAsk(t){if(!hasChoice(t))return Promise.resolve(t);return new Promise(res=>{
  const groups=[];t.replace(FILL_RE,(m,g)=>{groups.push(g.split('|'));return m});const pick=groups.map(()=>null);
  const o=document.createElement('div');o.className='overlay';
  const show=()=>{let n=0;return esc(t).replace(/\[([^\[\]|]+(?:\|[^\[\]|]+)+)\]/g,()=>{const k=n++;return pick[k]!==null?`<b>${esc(pick[k])}</b>`:'<b class="fillgap">___</b>'})};
  const draw=()=>{o.innerHTML=`<div class="dialog" role="dialog" aria-modal="true"><b>Pick the words</b><div class="fillprev">${show()}</div>
    ${groups.map((g,gi)=>`<div class="seg fillseg" role="group">${g.map((w,wi)=>`<button type="button" class="${pick[gi]===w?'on':''}" data-g="${gi}" data-w="${wi}">${esc(w)}</button>`).join('')}</div>`).join('')}
    <div class="row"><button type="button" class="btn grow" data-x>Cancel</button></div></div>`};
  draw();o.addEventListener('click',e=>{if(e.target===o||e.target.closest('[data-x]')){o.remove();res(null);return}
    const b=e.target.closest('[data-g]');if(!b)return;pick[+b.dataset.g]=groups[+b.dataset.g][+b.dataset.w];
    if(pick.every(x=>x!==null)){let n=0;o.remove();res(t.replace(FILL_RE,()=>pick[n++]));return}draw()});
  document.body.appendChild(o)})}
const defPick=ti=>{const x={...ti,mat:ti.defMat||[],msel:{}},ro=new Set([...(ti.msro&&!x.mat.length?['m']:[]),...(ti.mrows||[]).filter(r=>r.sro).map(r=>r.id)])/* rows that start faded (11j) */,L=slotDefs(x,k=>(slotAll(k)||mgOn(x,k))&&!(k&&ro.has(k.split('|')[0])));return L.filter((c,k)=>!L.slice(0,k).some(y=>y.t===c.t&&cRow(x,y)===cRow(x,c))).map(c=>autoPk(c))};
/* Another comment was picked or typed: the row's ★ defaults go, except one with And on (p.and, 11k) */
const dropAuto=(it,row)=>{it.picked=(it.picked||[]).filter(p=>!p.auto||p.and||(row!==undefined&&cRow(it,p)!==row))};
const newItem=ti=>({id:uid(),name:ti.name,...(ti.from?{from:ti.from,base:ti.base}:{}),rating:'',notes:'',picked:defPick(ti),photos:[],mat:ti.defMat?[...ti.defMat]:[],mats:ti.mats?[...ti.mats]:undefined,mrows:cpRows(ti.mrows),msel:{},...(ti.matName?{matName:ti.matName}:{}),...(ti.npma?{npma:ti.npma}:{}),...(ti.share?{share:ti.share}:{}),...(ti.scx?{scx:[...ti.scx]}:{}),...(ti.mrk?{mrk:ti.mrk}:{}),...(ti.mown?{mown:1}:{}),...(ti.hid?{hid:ti.hid}:{}),...(ti.mhid?{mhid:ti.mhid}:{}),locs:ti.locs?[...ti.locs]:undefined,comments:[...(ti.comments||[])]});
const newSection=(ts,name)=>{const ns={id:uid(),name:name||ts.name,base:ts.name,locs:ts.locs?[...ts.locs]:undefined,links:(ts.links||[]).map(l=>({...l})),items:ts.items.map(ti=>{const n=newItem(ti);if(ti.soff&&!ti.npma)n.off=1/* starts faded (11j) */;return n}),refs:(ts.refs||[]).map(r=>({...r,off:false}))};
  for(const it of ns.items)fillPicks(it,ns);return ns};
/* Material / type options per item name (both templates). Items without a list can get one in Edit templates. */
const MATS={
 'Driveway':['Concrete','Asphalt','Gravel','Pavers','Dirt'],
 'Walkways':['Concrete','Pavers','Brick','Stone','Gravel'],
 'Patio':['Concrete','Pavers','Brick','Stone','Wood'],
 'Decks, porches & balconies':['Wood','Pressure-treated wood','Composite','Concrete','PVC'],
 'Exterior steps & railings':['Concrete','Wood','Brick','Metal','Composite'],
 'Fences & retaining walls':['Wood','Vinyl','Chain link','Concrete block','Stone','Timber'],
 'Roof covering':['Asphalt shingle','Architectural shingle','Metal','Rolled roofing','Slate','Tile','Wood shake','Membrane (EPDM/TPO)'],
 'Flashing':['Aluminum','Galvanized steel','Copper','Rubber boot'],
 'Gutters & downspouts':['Aluminum','Vinyl','Galvanized steel','Copper','None'],
 'Skylights':['Fixed','Venting','Tubular'],
 'Chimney (exterior)':['Brick','Stone','Metal','Siding-clad','Concrete block'],
 'Roof vents & penetrations':['Ridge vent','Box vents','Turbine','Power vent','Gable vents'],
 'Siding / cladding':['Brick','Vinyl','Metal','Wood','Composite','Concrete','Fiber cement','Stucco','Stone','Aluminum'],
 'Trim, soffit & fascia':['Aluminum','Vinyl','Wood','Composite','Fiber cement'],
 'Exterior doors':['Steel','Wood','Fiberglass','Sliding glass','Storm door'],
 'Windows (exterior)':['Vinyl','Wood','Aluminum','Clad wood','Fiberglass','Double hung','Single hung','Casement','Slider','Fixed'],
 'Windows (interior)':['Vinyl','Wood','Aluminum','Double hung','Single hung','Casement','Slider','Fixed'],
 'Foundation walls':['Poured concrete','Concrete block','Stone','Brick','Wood'],
 'Basement / crawlspace':['Full basement','Partial basement','Crawlspace','Slab'],
 'Floor structure':['Dimensional lumber','I-joists','Floor trusses','Concrete'],
 'Columns & beams':['Steel','Wood','LVL','Masonry','Adjustable steel posts'],
 'Wall structure':['Wood frame','Masonry','Steel'],
 'Roof framing & sheathing':['Rafters','Trusses','Plywood','OSB','Plank'],
 'Insulation':['Fiberglass batt','Blown fiberglass','Cellulose','Spray foam','Rock wool','Vermiculite'],
 'Attic ventilation':['Ridge','Soffit','Gable','Box','Power'],
 'Attic access':['Scuttle hatch','Pull-down stairs','Walk-up stairs'],
 'Service entrance & meter':['Overhead','Underground'],
 'Main panel':['100 amp','150 amp','200 amp','Breakers','Fuses'],
 'Sub-panels':['Breakers','Fuses'],
 'Branch wiring':['Copper NM (Romex)','Aluminum','Knob & tube','Armored (BX/MC)','Conduit'],
 'Water supply piping':['Copper','PEX','CPVC','Galvanized','Polybutylene','PVC'],
 'Drain, waste & vent':['PVC','ABS','Cast iron','Galvanized','Copper'],
 'Water heater':['Gas','Electric','Propane','Tankless','Heat pump','Oil'],
 'Fuel / gas lines':['Black iron','CSST','Copper','Propane'],
 'Well equipment':['Submersible pump','Jet pump','Pressure tank'],
 'Heating equipment':['Gas forced air','Electric forced air','Heat pump','Boiler','Electric baseboard','Propane','Oil'],
 'Cooling equipment':['Central air','Heat pump','Ductless mini-split','Window units','None'],
 'Ductwork & distribution':['Sheet metal','Flex duct','Ductboard'],
 'Fireplace / wood stove':['Masonry fireplace','Prefab (zero clearance)','Wood stove','Gas insert','Gas logs','Pellet stove'],
 'Walls & ceilings':['Drywall','Plaster','Paneling'],
 'Walls & ceiling':['Drywall','Plaster','Paneling'],
 'Floors':['Carpet','Hardwood','Laminate','Vinyl / LVP','Tile','Concrete'],
 'Floor':['Carpet','Hardwood','Laminate','Vinyl / LVP','Tile','Concrete'],
 'Interior doors':['Hollow core','Solid wood','Pocket','Bi-fold'],
 'Door':['Hollow core','Solid wood','Pocket','Bi-fold'],
 'Cabinets & countertops':['Laminate','Granite','Quartz','Solid surface','Butcher block','Tile'],
 'Range / cooktop / oven':['Gas','Electric','Induction'],
 'Tub / shower':['Fiberglass','Acrylic','Tile','Cast iron','Steel'],
 'Garage door':['Steel','Wood','Aluminum','Fiberglass'],
 'Garage floor':['Concrete','Gravel'],
 'Dryer vent':['Rigid metal','Semi-rigid metal','Foil flex','Vinyl flex'],
 'Weather-resistive barrier':['House wrap','Felt paper','ZIP System sheathing','Fluid-applied'],
 'Window & door flashing':['Flashing tape','Metal flashing','Sill pan'],
 'Sill plate':['Treated lumber','Untreated lumber'],
 'Anchor bolts':['J-bolts','Anchor straps','Wedge anchors'],
 'Crawlspace':['Vented','Unvented (conditioned)'],
 'Joists & beams':['Dimensional lumber','I-joists','Floor trusses','LVL','Steel beam'],
 'Subfloor':['OSB','Plywood','AdvanTech'],
 'Studs':['2x4','2x6','Steel'],
 'Headers':['Dimensional lumber','LVL','Insulated header'],
 'Wall bracing & sheathing':['OSB','Plywood','ZIP System','Foam board','Let-in bracing'],
 'Trusses & rafters':['Trusses','Rafters'],
 'Roof sheathing':['OSB','Plywood','ZIP System'],
 'Insulation installation':['Fiberglass batt','Open-cell spray foam','Closed-cell spray foam','Blown-in','Rock wool'],
 'Gas piping':['Black iron','CSST','Copper'],
 'Duct installation & support':['Sheet metal','Flex duct','Ductboard'],
 'Dryer exhaust':['Rigid metal','Semi-rigid metal','Foil flex','Vinyl flex'],
 'Panel location & clearance':['100 amp','150 amp','200 amp']
};
const matsOf=it=>it.mats||MATS[itemBase(it)]||MATS[it.name]||[];
/* Extra material/type rows per item (Jacob 2026-12-11, e.g. Main Panel: Amperage, Main wire, Branch wire). Template item: mrows [{id,name,opts}].
   Inspection item: msel {rowId:[values]}. Comments can sit under one material option: c.mg = 'm|Value' (main row) or rowId+'|Value'. */
const mrowsOf=it=>it.mrows||[];
const cpRows=r=>r?r.map(x=>({id:x.id,...(x.rk?{rk:x.rk}:{}),...(x.own?{own:1}:{}),...(x.hid?{hid:x.hid}:{}),...(x.opt?{opt:1}:{}),...(x.sna?{sna:1}:{}),...(x.sro?{sro:1}:{}),...(x.of?{of:x.of}:{}),name:x.name,opts:[...(x.opts||[])]})):undefined;
/* Jacob 2026-12-15: a blank first-row name stays blank (no "Material / type" label on screen or in the report). matLbl is only for Edit template wording. */
const matName=it=>(it.matName||'').trim();
const matLbl=it=>matName(it)||'Type';
const matLines=it=>[...((it.mat||[]).length?[{n:matName(it),v:it.mat}]:[]),...mrowsOf(it).map(r=>({n:r.name||'Type',v:(it.msel||{})[r.id]||[]})).filter(x=>x.v.length)];
const anyMat=it=>(it.mat||[]).length||Object.values(it.msel||{}).some(a=>a.length);
/* c.mg rowId+'|*' = comments for the whole row (e.g. Branch wire defects), shown once any option in that row is picked (always, for a row with no options, e.g. Roof Covering > Condition); heading = the row name */
const mgKeys=it=>[...matsOf(it).map(v=>'m|'+v),...(matsOf(it).length?['m|*']:[]),...mrowsOf(it).flatMap(r=>[...(r.opts||[]).map(v=>r.id+'|'+v),r.id+'|*'])];
const mgRow=(it,k)=>{const r=String(k).split('|')[0];return r==='m'?null:mrowsOf(it).find(x=>x.id===r)};
const mgVal0=k=>String(k||'').split('|').slice(1).join('|');
const mgName=(it,k)=>{const row=mgRow(it,k),v=mgVal0(k);if(v==='*')return row?(row.name||'Type'):matLbl(it);return (row?(row.name||'Type')+': ':'')+v};
const mgOn=(it,k)=>{const [r,...v]=String(k).split('|'),val=v.join('|');if(val==='*'){const row=mrowsOf(it).find(x=>x.id===r);return !row||!(row.opts||[]).length||((it.msel||{})[r]||[]).length>0}return r==='m'?(it.mat||[]).includes(val):((it.msel||{})[r]||[]).includes(val)};
/* Picked comments in report order: one group per material (heading = the material), then the general ones */
function pkGroups(it,list){const keys=mgKeys(it),g=new Map();for(const p of list){const k=p.mg&&keys.includes(p.mg)?p.mg:'';if(!g.has(k))g.set(k,[]);g.get(k).push(p)}
  const out=[...g.keys()].filter(k=>k).sort((a,b)=>keys.indexOf(a)-keys.indexOf(b)).map(k=>({h:mgVal0(k)==='*'?(mgRow(it,k)?(mgRow(it,k).name||'Type'):matLbl(it)):mgVal0(k),list:g.get(k)}));if(g.has(''))out.push({h:null,list:g.get('')});return out}
/* Report blocks (Jacob 2026-12-11): each material/type row line, with the picked comments for that row right under it (no repeated heading).
   A row with no line (nothing picked, e.g. Condition) gets its name as a heading. rest = comments not under any row. */
function matBlocks(it,list){const C=(it.comments||[]).map(cm).filter(c=>c.mg);list=list.map(p=>{if(p.mg)return p;const c=C.find(c=>c.t===p.text||c.t===p.src);return c?{...p,mg:c.mg}:p});const keys=mgKeys(it),rows=[{id:'m',n:matName(it),v:it.mat||[]},...mrowsOf(it).map(r=>({id:r.id,n:r.name||'Type',v:(it.msel||{})[r.id]||[]}))],used=new Set(),out=[];
  for(const R of rows){const L=list.filter(p=>p.mg&&keys.includes(p.mg)&&p.mg.split('|')[0]===R.id).sort((a,b)=>keys.indexOf(a.mg)-keys.indexOf(b.mg));L.forEach(p=>used.add(p));
    if(R.v.length)out.push({line:{n:R.n,v:R.v},list:L});else if(L.length)out.push({head:R.id==='m'||!L.every(p=>p.mg.endsWith('|*'))?L.map(p=>mgVal0(p.mg)).filter(v=>v!=='*')[0]||R.n:R.n,list:L})}
  return {blocks:out,rest:list.filter(p=>!used.has(p))}}
/* What stands between a picked option and the words after it: a dash, not a period (Jacob 2027-01-01: "Concrete - Showing wear"). Returns [value, separator].
   A period typed at the end of the option itself gives way to the dash; an option ending in ! ? or a dash, or a comment that starts with a dash, gets no second one.
   The space before the dash doesn't break, so a line never starts with the dash. */
const optDash=(val,next)=>/[!?:\-–—]\s*$/.test(val)||/^\s*[-–—]/.test(next||'')?[val,' ']:[val.replace(/([^.])\.\s*$/,'$1'),'\u00a0- '];
/* Jacob 2026-12-15: every row prints in the same style, "Row name: value - first comment", and the rest of that row's comments under it.
   No value picked: the first comment starts right after the row name. one = the only line and it has no name (table layout). */
function blkRow(b,one){const label=b.line?(one||!b.line.n?'':b.line.n):(b.head||''),val=b.line?b.line.v.join(', '):'',f=b.list[0],first=(label||val)&&f&&!(f.subs||[]).length?f:null;
  const v2=first&&val&&first.text.trim().toLowerCase().startsWith(val.toLowerCase())?'':val; /* the comment already names the value ("3 Tab Asphalt Shingles (Average life…)"): print it once */
  const [v3,sep]=v2&&first?optDash(v2,first.text):[v2,''];
  return {label,val:v3,first,rest:first?b.list.slice(1):b.list,sep}}
const pkGrouped=it=>(it.picked||[]).some(p=>p.mg&&mgKeys(it).includes(p.mg));
/* Location tags (Jacob 2026-12-09): optional, per item; the list comes from the item, else its section, else the standard list */
const LOC0=['North','South','East','West','1st Floor','2nd Floor','Basement'];
const secOfItem=it=>(S.insp&&S.insp.sections.find(s=>s.items.includes(it)))||{};
const locsOf=it=>it.locs||secOfItem(it).locs||LOC0;
const locTxt=it=>(it.loc||[]).length?' ('+it.loc.join(', ')+')':'';
const itemBase=it=>it.base||it.name.replace(/\s+\d+$/,'');
const baseName=s=>s.base||s.name.replace(/\s+\d+$/,'');

