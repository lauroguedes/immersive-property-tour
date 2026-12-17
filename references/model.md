# Model contract

Edit private/property.json in the generated project. Run `npm run validate` often. Use the complete [pavilion example](../examples/pavilion.json) for the shape of each record. Omit its demo flag. Input IDs come from private/sources.json.

| Field | Meaning |
| --- | --- |
| title, location, summary, facts | Required public strings. Use a broad region and verified facts. |
| plans, scale, notes | Array of plan IDs, calibration string and array of private decisions. |
| boxes | Each row is [label, [x,y,z], [width,depth,height], finish, rotationDegrees]. Coordinates describe the centre in metres. Z points up. Positive rotation turns X toward Y. |
| windows | [[x1,y1], [x2,y2], sillZ, height, bayCount] for an axis-aligned opening. Split adjacent walls and include sill and header as needed. |
| entry | Optional [hingeX,hingeY,hingeZ,width,height,startPercent,endPercent]. The closed door extends toward +X and opens toward +Y. Leave an actual gap. Change the pivot for a different swing. |
| lights | [x,y,z,power] for warm downward fixtures. Start near 70–110 W and review both renderers. |
| route | [percent,x,y,z,heading,pitch,verticalFov]. Heading in degrees clockwise from +Y, pitch positive up. Unwrap yaw and insert intermediate keys. Start at 0 and end at 100. |
| rooms | Ordered chapter records described below. |

Use exact palette names in blender/scripts/kit.py and furniture.py. Include at least one broad static receiver such as a Concrete wall, Oak ceiling or Travertine floor. Keep the base colour UV set and the separate indirect light UV set. Use the details.furnish(plan) hook for geometry beyond boxes and for sloped roofs, curved elements, steps, planting and bespoke furniture. See [a furnishing example](../examples/pavilion.py). Set small bevels, correct grain direction and floor contact. Avoid duplicate faces.

Each chapter needs unique name, title, line, level, feature, description, finish, detail, point [x,y,z] on its subject, and look [left,right,up,down] in degrees from 0 to 85. Set sources to photo IDs for that view. For a view supported only by plans, use the relevant plan IDs, set inferred to true and explain in notes. The first from and shot are 0. Each from starts a new chapter. Each integer shot matches a route key in its chapter. The last shot is 100. Allow room for the closing interface. Use a dedicated end vista if needed.

The camera samples 20 intervals per percent. Leave clearance through openings and above stairs. Set keys before, within and after each narrow passage. Avoid cutting through walls on turns. A closed door must open before the lens crosses. Retain the EntryPivot name for the animated door. Additional animated nodes need synchronized changes to the Blender sampler, optimizer and browser. Inspect drafts on both sides of every threshold.
