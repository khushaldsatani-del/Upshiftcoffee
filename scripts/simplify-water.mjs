// Step 1 of `npm run optimize:model`: thin out the condensation droplets (the "Water"
// material), which are ~85% of each can's geometry. Only those primitives are touched;
// the can body, label and ridges keep every vertex. `error` is a fraction of the mesh's
// size: 0.0003 is ~40 µm on a 13 cm can, well under a pixel on screen.
// Usage: node scripts/simplify-water.mjs <in.glb> <out.glb> [error=0.0003]
import { NodeIO } from '@gltf-transform/core'
import { ALL_EXTENSIONS } from '@gltf-transform/extensions'
import { simplifyPrimitive } from '@gltf-transform/functions'
import { MeshoptSimplifier } from 'meshoptimizer'

const [input, output, error = '0.0003'] = process.argv.slice(2)
await MeshoptSimplifier.ready
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS)
const doc = await io.read(input)
for (const mesh of doc.getRoot().listMeshes()) {
  for (const prim of mesh.listPrimitives()) {
    if (prim.getMaterial()?.getName() !== 'Water') continue
    const before = prim.getAttribute('POSITION').getCount()
    simplifyPrimitive(prim, { simplifier: MeshoptSimplifier, ratio: 0, error: Number(error), lockBorder: false })
    console.log(`${mesh.getName()} droplets: ${before} -> ${prim.getAttribute('POSITION').getCount()} vertices`)
  }
}
await io.write(output, doc)
