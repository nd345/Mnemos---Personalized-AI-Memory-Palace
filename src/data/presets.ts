import type {
  MemoryPalace,
  MnemonicStyle,
  PalaceLayout,
  PalaceTheme,
} from '../types/palace';

export interface StudyTemplate {
  id: string;
  label: string;
  subject: string;
  recommendedTheme: PalaceTheme;
  recommendedLayout: PalaceLayout;
  recommendedStyle: MnemonicStyle;
  studyMaterial: string;
}

export const STUDY_TEMPLATES: StudyTemplate[] = [
  {
    id: 'krebs-cycle',
    label: 'Krebs Cycle',
    subject: 'Cellular Respiration — The Krebs Cycle',
    recommendedTheme: 'conservatory',
    recommendedLayout: 'rotunda',
    recommendedStyle: 'surreal',
    studyMaterial: `1. Citrate: Acetyl-CoA (2C) combines with Oxaloacetate (4C) to form 6-carbon Citrate.
2. Isocitrate: Citrate rearranges its hydroxyl group into its isomer Isocitrate via aconitase.
3. Alpha-Ketoglutarate: Oxidative decarboxylation releases the first CO2 and produces NADH.
4. Succinyl-CoA: Second CO2 is released, generating another NADH and attaching Coenzyme A.
5. Succinate: Substrate-level phosphorylation converts GDP to GTP (ATP equivalent).
6. Fumarate: Oxidation transfers two hydrogens to FAD, creating FADH2.
7. Malate: Water is added across the double bond to hydrate Fumarate into Malate.
8. Oxaloacetate: Final oxidation generates the third NADH and regenerates the starting 4-carbon acceptor.`,
  },
  {
    id: 'ww1-causes',
    label: 'Causes of WWI',
    subject: 'Origins & Escalation of World War I (1914)',
    recommendedTheme: 'library',
    recommendedLayout: 'gallery',
    recommendedStyle: 'narrative',
    studyMaterial: `Militarism: European powers engaged in a fierce naval and army arms race, especially the Anglo-German Dreadnought rivalry.
Alliances: Europe split into two rigid defense blocs — the Triple Entente (Britain, France, Russia) and the Triple Alliance (Germany, Austria-Hungary, Italy).
Imperialism: Competition over colonies in Africa and Asia heightened distrust, notably the Moroccan Crises.
Nationalism: Pan-Slavic independence movements in the Balkans threatened the multi-ethnic Austro-Hungarian Empire.
Sarajevo Assassination: On June 28, 1914, Gavrilo Princip assassinated Archduke Franz Ferdinand.
The July Crisis & Blank Check: Germany pledged unconditional support to Austria-Hungary, turning a regional ultimatum into a continental chain reaction.
Schlieffen Plan: Germany invaded neutral Belgium to strike France quickly, bringing Britain into the war.`,
  },
  {
    id: 'cell-organelles',
    label: 'Cell Organelles',
    subject: 'Eukaryotic Cell Architecture & Organelles',
    recommendedTheme: 'observatory',
    recommendedLayout: 'sanctum',
    recommendedStyle: 'sensory',
    studyMaterial: `Nucleus: Houses chromosomal DNA and coordinates gene transcription inside a double nuclear envelope.
Mitochondria: Double-membraned powerhouse performing oxidative phosphorylation to synthesize ATP.
Rough Endoplasmic Reticulum: Ribosome-studded membrane labyrinth folding and modifying secreted proteins.
Golgi Apparatus: Stacked cisternae that sort, tag, and package proteins into transport vesicles.
Lysosome: Acidic recycling chamber filled with hydrolytic enzymes that break down worn cellular debris.
Cytoskeleton: Dynamic network of microtubules and actin filaments providing structural tracks and cell movement.
Plasma Membrane: Selectively permeable phospholipid bilayer governing signaling and ion transport.`,
  },
  {
    id: 'http-codes',
    label: 'HTTP Status Codes',
    subject: 'Web Engineering — Essential HTTP Status Codes',
    recommendedTheme: 'courtyard',
    recommendedLayout: 'gallery',
    recommendedStyle: 'wordplay',
    studyMaterial: `200 OK: The request succeeded and the requested resource is returned.
201 Created: A new resource has been successfully forged on the server.
301 Moved Permanently: The address has permanently relocated to a new URI.
304 Not Modified: Cached version is still fresh; no body needs to be re-sent.
401 Unauthorized: Identity credentials are missing or invalid — prove who you are.
403 Forbidden: Identity is known, yet entry to this chamber is strictly barred.
404 Not Found: No resource exists at the requested path.
429 Too Many Requests: Rate limit exceeded; pause before sending more traffic.
503 Service Unavailable: The server is temporarily overloaded or undergoing maintenance.`,
  },
];

export const DEFAULT_PALACE: MemoryPalace = {
  id: 'default-cranial-observatory',
  title: 'The Observatory of the Senses',
  subject: 'Core Cranial Nerves & Pathways',
  subtitle: 'An architectural walk through neural perception, motion, and autonomic command',
  architecturalNarrative:
    'Built as a grand neoclassical rotunda beneath a bronze celestial dome, this palace arranges eight vital cranial nerves along an illuminated travertine promenade—progressing from pure sensory portals to muscular engines and deep visceral channels.',
  theme: 'observatory',
  layout: 'rotunda',
  mnemonicStyle: 'surreal',
  createdAt: '2026-12-04T09:00:00.000Z',
  rooms: [
    {
      id: 'room-sensory',
      name: 'Portico of Pure Senses',
      atmosphereNote: 'Warm sunlit travertine open to aromatic breezes and prismatic refractions.',
      accentHex: '#D4A359',
    },
    {
      id: 'room-motion',
      name: 'Colonnade of Motion',
      atmosphereNote: 'Rhythmic brass pendulums and taut mechanical arcs governing gaze and expression.',
      accentHex: '#5FA8D3',
    },
    {
      id: 'room-viscera',
      name: 'Sanctum of Deep Resonance',
      atmosphereNote: 'Echoing marble apse attuned to voice, equilibrium, and the wandering vagus.',
      accentHex: '#4FA68C',
    },
  ],
  loci: [
    {
      id: 'locus-1',
      index: 1,
      roomId: 'room-sensory',
      term: 'CN I — Olfactory Nerve',
      definition: 'Purely sensory nerve carrying smell signals from the nasal mucosa directly to the olfactory bulb, bypassing the thalamus.',
      mnemonicTitle: 'The Perfumed Pine Tree',
      visualScene:
        'A sculpted cedar bonsai tree grows straight out of a glowing glass perfume flask, wafting clove-scented mist past the entry gate.',
      sensoryCue: 'Sharp scent of toasted cloves and cedar resin drifting through warm air.',
      spatialAnchor: 'At the eastern entry arch beside the sunlit bronze threshold.',
      recallQuestion: 'Which cranial nerve carries olfaction and uniquely bypasses the thalamus?',
      sculptureArchetype: 'botanical_tree',
      heroMotif: 'tree',
      baseMotif: 'flask',
      primaryColorHex: '#D4A359',
      accentColorHex: '#5FA88A',
      motionStyle: 'levitate',
      scaleFactor: 1.05,
      mastery: 'unseen',
    },
    {
      id: 'locus-2',
      index: 2,
      roomId: 'room-sensory',
      term: 'CN II — Optic Nerve',
      definition: 'Purely sensory nerve transmitting visual information from retinal ganglion cells through the optic chiasm to the visual cortex.',
      mnemonicTitle: 'The All-Seeing Atom Eye',
      visualScene:
        'A luminous sapphire eye rests atop a spinning brass compass while orbiting golden photon rings cross beams in an X-shaped chiasm.',
      sensoryCue: 'A crisp refractive shimmer like sunlight through cut prism glass.',
      spatialAnchor: 'Centered beneath the first meridian arch of the Portico.',
      recallQuestion: 'Where do visual fibers from CN II partially cross on their way to the occipital cortex?',
      sculptureArchetype: 'orrery',
      heroMotif: 'eye',
      baseMotif: 'compass',
      accentMotif: 'crown',
      primaryColorHex: '#4E94C4',
      accentColorHex: '#E5C07B',
      motionStyle: 'orbit',
      scaleFactor: 1.1,
      mastery: 'unseen',
    },
    {
      id: 'locus-3',
      index: 3,
      roomId: 'room-motion',
      term: 'CN III — Oculomotor Nerve',
      definition: 'Controls four of the six extraocular muscles, raises the upper eyelid, and constricts the pupil via parasympathetic fibers.',
      mnemonicTitle: 'The Clockwork Lighthouse Eye',
      visualScene:
        'A rotating brass observatory beacon powered by a spinning cogwheel steers a wide-awake eye beam upward, downward, and inward.',
      sensoryCue: 'The steady mechanical click of an iris diaphragm tightening.',
      spatialAnchor: 'Mounted on the northern fluted pedestal overlooking the central floor compass.',
      recallQuestion: 'Besides moving four eye muscles, what two automatic actions does CN III govern?',
      sculptureArchetype: 'beacon_lantern',
      heroMotif: 'beacon',
      baseMotif: 'gear',
      accentMotif: 'eye',
      primaryColorHex: '#E09F3E',
      accentColorHex: '#7CC6FE',
      motionStyle: 'rotate_gears',
      scaleFactor: 1.0,
      mastery: 'unseen',
    },
    {
      id: 'locus-4',
      index: 4,
      roomId: 'room-motion',
      term: 'CN V — Trigeminal Nerve',
      definition: 'Largest cranial nerve with three branches (ophthalmic, maxillary, mandibular) providing facial sensation and motor control for chewing.',
      mnemonicTitle: 'The Three-Pronged Quartz Crown',
      visualScene:
        'A jagged cluster of mineral quartz spires rises beneath a royal brass crown, snapping three sensory sparks across forehead, cheek, and jaw.',
      sensoryCue: 'A cool tingling breeze across the cheekbone paired with a rhythmic crunch.',
      spatialAnchor: 'Standing in the northwest alcove framed by twin travertine columns.',
      recallQuestion: 'Name the three divisions of CN V and its primary motor action.',
      sculptureArchetype: 'crystal_spire',
      heroMotif: 'crystal',
      accentMotif: 'crown',
      primaryColorHex: '#7B9ACC',
      accentColorHex: '#E5B869',
      motionStyle: 'pulse_rings',
      scaleFactor: 1.08,
      mastery: 'unseen',
    },
    {
      id: 'locus-5',
      index: 5,
      roomId: 'room-motion',
      term: 'CN VII — Facial Nerve',
      definition: 'Drives muscles of facial expression, carries taste from the anterior two-thirds of the tongue, and innervates tear and salivary glands.',
      mnemonicTitle: 'The Chiming Elixir Flask',
      visualScene:
        'A glowing citrus-filled alchemical flask rings a swinging brass bell whenever it pours tears and sweet nectar across the stone basin.',
      sensoryCue: 'Tangy citrus sweetness on the tip of the tongue and soft glass chimes.',
      spatialAnchor: 'Set at the western curve of the Colonnade opposite the entry.',
      recallQuestion: 'Which region of the tongue receives taste sensation from the facial nerve?',
      sculptureArchetype: 'alchemical_vessel',
      heroMotif: 'flask',
      accentMotif: 'bell',
      primaryColorHex: '#C97B63',
      accentColorHex: '#6EC5B8',
      motionStyle: 'levitate',
      scaleFactor: 1.0,
      mastery: 'unseen',
    },
    {
      id: 'locus-6',
      index: 6,
      roomId: 'room-viscera',
      term: 'CN VIII — Vestibulocochlear Nerve',
      definition: 'Purely sensory nerve dedicated to hearing (cochlear branch) and spatial balance/head acceleration (vestibular branch).',
      mnemonicTitle: 'The Balanced Harmonic Harp',
      visualScene:
        'A poised brass balance scale tilts gently beneath a golden-stringed harp, uniting acoustic pitch with inner-ear equilibrium.',
      sensoryCue: 'A pure warm harmonic chord settling into stillness.',
      spatialAnchor: 'Anchored at the southwestern threshold entering the Sanctum.',
      recallQuestion: 'What two distinct sensory systems are united within CN VIII?',
      sculptureArchetype: 'balance_scale',
      heroMotif: 'harp',
      baseMotif: 'scale',
      primaryColorHex: '#D4A359',
      accentColorHex: '#8FB8DE',
      motionStyle: 'pendulum',
      scaleFactor: 1.05,
      mastery: 'unseen',
    },
    {
      id: 'locus-7',
      index: 7,
      roomId: 'room-viscera',
      term: 'CN X — Vagus Nerve',
      definition: 'The "wandering" nerve delivering primary parasympathetic control to the heart, lungs, and digestive tract, plus speech and swallowing.',
      mnemonicTitle: 'The Anchored Clockwork Heart',
      visualScene:
        'A pulsing crimson heart anchored to a heavy brass ship anchor steadies its beat like a maritime metronome through deep viscera.',
      sensoryCue: 'A slow, deep, reassuring heartbeat resonating through marble stone.',
      spatialAnchor: 'Occupying the southern apse beneath the carved laurel cornice.',
      recallQuestion: 'Why is CN X called the wandering nerve, and which autonomic division does it dominate?',
      sculptureArchetype: 'mechanical_heart',
      heroMotif: 'heart',
      baseMotif: 'anchor',
      primaryColorHex: '#B85450',
      accentColorHex: '#52B788',
      motionStyle: 'pulse_rings',
      scaleFactor: 1.12,
      mastery: 'unseen',
    },
    {
      id: 'locus-8',
      index: 8,
      roomId: 'room-viscera',
      term: 'CN XII — Hypoglossal Nerve',
      definition: 'Purely motor nerve controlling intrinsic and extrinsic tongue muscles essential for clear articulation and swallowing.',
      mnemonicTitle: 'The Orator’s Chiming Folio',
      visualScene:
        'An open illuminated folio chimes with a tiny golden bell above its pages, reciting crisp articulated vowels into the rotunda dome.',
      sensoryCue: 'Crisp parchment turning and the resonant clarity of spoken vowels.',
      spatialAnchor: 'At the final southeastern plinth completing the rotunda circuit.',
      recallQuestion: 'What is the sole functional role of the hypoglossal nerve (CN XII)?',
      sculptureArchetype: 'floating_tome',
      heroMotif: 'book',
      accentMotif: 'bell',
      primaryColorHex: '#8D6E63',
      accentColorHex: '#E9C46A',
      motionStyle: 'levitate',
      scaleFactor: 1.0,
      mastery: 'unseen',
    },
  ],
};
