import 'dotenv/config';
import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const isProduction = process.env.NODE_ENV === 'production';

const VALID_THEMES = ['observatory', 'conservatory', 'library', 'courtyard'] as const;
const VALID_LAYOUTS = ['gallery', 'rotunda', 'sanctum'] as const;
const VALID_STYLES = ['surreal', 'narrative', 'sensory', 'wordplay'] as const;
const VALID_ARCHETYPES = [
  'orrery',
  'hourglass',
  'crystal_spire',
  'mechanical_heart',
  'floating_tome',
  'botanical_tree',
  'balance_scale',
  'resonant_harp',
  'alchemical_vessel',
  'beacon_lantern',
  'helical_dna',
  'compass_monolith',
] as const;
const VALID_MOTIONS = [
  'orbit',
  'levitate',
  'pendulum',
  'pulse_rings',
  'rotate_gears',
] as const;

const VALID_MOTIFS = [
  'bus',
  'aircraft',
  'antlers',
  'anchor',
  'compass',
  'beacon',
  'rocket',
  'ship',
  'crown',
  'key',
  'tower',
  'bridge',
  'heart',
  'brain',
  'dna_helix',
  'atom',
  'tree',
  'crystal',
  'book',
  'hourglass',
  'scale',
  'harp',
  'flask',
  'gear',
  'sword',
  'shield',
  'bell',
  'clock',
  'eye',
  'flame',
  'wave',
  'mountain',
  'mecha_bot',
  'iron_helmet',
  'capture_orb',
  'electric_totem',
  'trophy',
  'laser_blade',
  'starfighter',
  'microphone',
] as const;

function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error(
      'GEMINI_API_KEY is not configured. Add your key in Settings > Secrets to generate custom memory palaces.'
    );
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

function isTransientError(err: unknown): boolean {
  const raw = err instanceof Error ? err.message : String(err);
  return (
    raw.includes('503') ||
    raw.includes('UNAVAILABLE') ||
    raw.includes('high demand') ||
    raw.includes('overloaded') ||
    raw.includes('500') ||
    raw.includes('INTERNAL') ||
    raw.includes('429') ||
    raw.includes('RESOURCE_EXHAUSTED') ||
    raw.includes('ECONNRESET') ||
    raw.includes('fetch failed')
  );
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function generateJsonWithRetry(
  ai: GoogleGenAI,
  params: {
    contents: string;
    systemInstruction: string;
    responseSchema: Record<string, unknown>;
  }
): Promise<string> {
  const attempts: { model: string; useThinkingLow: boolean; delayBeforeMs: number }[] = [
    { model: 'gemini-4-hydrogen', useThinkingLow: true, delayBeforeMs: 0 },
    { model: 'gemini-3.1-flash-lite', useThinkingLow: false, delayBeforeMs: 800 },
    { model: 'gemini-4-hydrogen', useThinkingLow: true, delayBeforeMs: 1800 },
  ];

  let lastError: unknown;

  for (const attempt of attempts) {
    if (attempt.delayBeforeMs > 0) {
      await sleep(attempt.delayBeforeMs);
    }
    try {
      const config: Record<string, unknown> = {
        systemInstruction: params.systemInstruction,
        responseMimeType: 'application/json',
        responseSchema: params.responseSchema,
      };
      if (attempt.useThinkingLow) {
        config.thinkingConfig = { thinkingLevel: ThinkingLevel.LOW };
      }

      const response = await ai.models.generateContent({
        model: attempt.model,
        contents: params.contents,
        config,
      });

      const text = (response.text ?? '').trim();
      if (text) return text;
      lastError = new Error('The AI returned an empty response. Please try again.');
    } catch (err) {
      lastError = err;
      if (!isTransientError(err)) {
        throw err;
      }
    }
  }

  throw lastError ?? new Error('Gemini service is temporarily busy. Please try again in a moment.');
}

function formatApiError(err: unknown): { status: number; message: string } {
  const raw = err instanceof Error ? err.message : String(err);
  console.error('[Mnemos Gemini error]', raw);

  // Extract nested message if the SDK returned a JSON string payload
  let extracted = raw;
  try {
    const start = raw.indexOf('{');
    if (start >= 0) {
      const parsed = JSON.parse(raw.slice(start));
      if (parsed?.error?.message) {
        extracted = String(parsed.error.message);
      }
    }
  } catch {
    // keep raw message
  }

  if (raw.includes('GEMINI_API_KEY')) {
    return { status: 500, message: raw };
  }
  if (raw.includes('API_KEY_INVALID') || raw.includes('PERMISSION_DENIED')) {
    return {
      status: 403,
      message: 'API key was rejected. Please verify your Gemini API key in Settings > Secrets.',
    };
  }
  if (raw.includes('RESOURCE_EXHAUSTED') || raw.includes('"code":429')) {
    return {
      status: 429,
      message: 'Rate limit reached for the Gemini API. Please wait a moment and try again.',
    };
  }
  if (raw.includes('"code":503') || raw.includes('UNAVAILABLE') || raw.includes('high demand')) {
    return {
      status: 503,
      message: 'The AI service is temporarily experiencing high demand. Please click Generate again in a few seconds.',
    };
  }
  return {
    status: 500,
    message: extracted || 'Failed to generate memory palace.',
  };
}

function sanitizeHex(hex: unknown, fallback: string): string {
  if (typeof hex === 'string' && /^#[0-9a-fA-F]{6}$/.test(hex.trim())) {
    return hex.trim();
  }
  return fallback;
}

const palaceResponseSchema = {
  type: Type.OBJECT,
  properties: {
    title: {
      type: Type.STRING,
      description: 'Evocative architectural name for the memory palace (3-7 words).',
    },
    subtitle: {
      type: Type.STRING,
      description: 'Concise subtitle summarizing the learning journey (8-16 words).',
    },
    architecturalNarrative: {
      type: Type.STRING,
      description: '2-sentence description of how the rooms and physical trail organize the study material.',
    },
    rooms: {
      type: Type.ARRAY,
      description: '2 to 4 thematic chambers that logically group the concepts.',
      items: {
        type: Type.OBJECT,
        properties: {
          id: { type: Type.STRING },
          name: { type: Type.STRING },
          atmosphereNote: { type: Type.STRING },
          accentHex: { type: Type.STRING, description: 'Hex color like #D4A359' },
        },
        required: ['id', 'name', 'atmosphereNote', 'accentHex'],
      },
    },
    loci: {
      type: Type.ARRAY,
      description: 'Ordered memory stations placed along the 3D palace route.',
      items: {
        type: Type.OBJECT,
        properties: {
          roomId: { type: Type.STRING, description: 'Must match one of the room ids.' },
          term: { type: Type.STRING, description: 'Concise concept/fact title to memorize.' },
          definition: { type: Type.STRING, description: 'Accurate, clear factual explanation (1-2 sentences).' },
          mnemonicTitle: { type: Type.STRING, description: 'Memorable symbolic sculpture name (3-6 words).' },
          personalConnection: {
            type: Type.STRING,
            description:
              'Short breakdown showing HOW the term connects to the character/movie/reference or wordplay (e.g. "Transformers · Bumblebee: AB (abs) + VON (won the fight) = ABVON").',
          },
          visualScene: {
            type: Type.STRING,
            description:
              'Unforgettable, vivid, surreal or symbolic 1-2 sentence visual image encoding the term and definition together.',
          },
          sensoryCue: {
            type: Type.STRING,
            description: 'Specific sound, texture, temperature, or scent cue to lock the memory in place.',
          },
          spatialAnchor: {
            type: Type.STRING,
            description: 'Exact architectural spot inside the room where this sculpture rests.',
          },
          recallQuestion: {
            type: Type.STRING,
            description: 'Focused active-recall quiz question testing this exact concept.',
          },
          sculptureArchetype: {
            type: Type.STRING,
            description:
              'Fallback category from: orrery, hourglass, crystal_spire, mechanical_heart, floating_tome, botanical_tree, balance_scale, resonant_harp, alchemical_vessel, beacon_lantern, helical_dna, compass_monolith',
          },
          heroMotif: {
            type: Type.STRING,
            description:
              'Primary 3D object sculpted on the pedestal that DIRECTLY depicts your mnemonic or wordplay (e.g. for ANBUS use "bus", for aviation use "aircraft", for time use "hourglass"). Must be one of the 32 motifs.',
          },
          accentMotif: {
            type: Type.STRING,
            description:
              'Second 3D object mounted on top of the heroMotif to complete the mnemonic pun or compound image (e.g. for ANBUS put "antlers" atop "bus"). Must be one of the 32 motifs.',
          },
          baseMotif: {
            type: Type.STRING,
            description:
              'Optional grounding 3D object beneath the heroMotif (e.g. "compass", "gear", "wave", "bridge", "shield", "mountain"). Must be one of the 32 motifs.',
          },
          primaryColorHex: { type: Type.STRING, description: 'Rich tasteful hex color (not neon).' },
          accentColorHex: { type: Type.STRING, description: 'Complementary metallic or mineral hex color.' },
          motionStyle: {
            type: Type.STRING,
            description: 'One of: orbit, levitate, pendulum, pulse_rings, rotate_gears',
          },
          scaleFactor: {
            type: Type.NUMBER,
            description: 'Number between 0.92 and 1.18 indicating visual prominence.',
          },
        },
        required: [
          'roomId',
          'term',
          'definition',
          'mnemonicTitle',
          'personalConnection',
          'visualScene',
          'sensoryCue',
          'spatialAnchor',
          'recallQuestion',
          'sculptureArchetype',
          'heroMotif',
          'accentMotif',
          'baseMotif',
          'primaryColorHex',
          'accentColorHex',
          'motionStyle',
          'scaleFactor',
        ],
      },
    },
  },
  required: ['title', 'subtitle', 'architecturalNarrative', 'rooms', 'loci'],
};

const remixLocusSchema = {
  type: Type.OBJECT,
  properties: {
    mnemonicTitle: { type: Type.STRING },
    personalConnection: { type: Type.STRING },
    visualScene: { type: Type.STRING },
    sensoryCue: { type: Type.STRING },
    recallQuestion: { type: Type.STRING },
    sculptureArchetype: { type: Type.STRING },
    heroMotif: { type: Type.STRING },
    accentMotif: { type: Type.STRING },
    baseMotif: { type: Type.STRING },
    primaryColorHex: { type: Type.STRING },
    accentColorHex: { type: Type.STRING },
    motionStyle: { type: Type.STRING },
  },
  required: [
    'mnemonicTitle',
    'personalConnection',
    'visualScene',
    'sensoryCue',
    'recallQuestion',
    'sculptureArchetype',
    'heroMotif',
    'accentMotif',
    'baseMotif',
    'primaryColorHex',
    'accentColorHex',
    'motionStyle',
  ],
};

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '1mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true });
  });

  app.post('/api/palace/generate', async (req, res) => {
    try {
      const {
        subject = '',
        studyMaterial = '',
        theme = 'observatory',
        layout = 'rotunda',
        mnemonicStyle = 'surreal',
        personalHooks = '',
        targetLociCount,
      } = req.body ?? {};

      const cleanMaterial = String(studyMaterial).trim();
      const cleanSubject = String(subject).trim() || 'Study Topic';
      const cleanHooks = String(personalHooks).trim();

      if (cleanMaterial.length < 15) {
        res.status(400).json({
          error: 'Please enter at least a few sentences or bullet points of study notes so we can architect your palace.',
        });
        return;
      }

      const safeTheme = (VALID_THEMES as readonly string[]).includes(theme)
        ? theme
        : 'observatory';
      const safeLayout = (VALID_LAYOUTS as readonly string[]).includes(layout)
        ? layout
        : 'rotunda';
      const safeStyle = (VALID_STYLES as readonly string[]).includes(mnemonicStyle)
        ? mnemonicStyle
        : 'surreal';
      const requestedCount = Math.max(
        4,
        Math.min(12, Number(targetLociCount) || 8)
      );

      const styleDirectives: Record<string, string> = {
        surreal:
          'Use absurd, exaggerated, physically impossible surreal juxtapositions (the Von Restorff isolation effect) that make the concept impossible to forget.',
        narrative:
          'Weave all loci into a single continuous dramatic story as the student walks from station 1 through the final chamber.',
        sensory:
          'Anchor every concept with intense tactile, auditory, olfactory, and temperature sensations tied to the physical sculpture.',
        wordplay:
          'Use clever phonetic puns, syllable breakdowns, and memorable sound-alike imagery turned into concrete 3D artifacts.',
      };

      const themeDescriptions: Record<string, string> = {
        observatory: 'Classical Marble Observatory with travertine colonnades, brass astrolabes, and sunlit meridians',
        conservatory: 'Victorian Botanical Conservatory with vaulted iron-and-glass arches, terracotta paths, and lush stone alcoves',
        library: 'Sunken Illuminated Library with carved oak stacks, stone vaults, warm brass lanterns, and inlaid parquet floors',
        courtyard: 'Serene Zen Cedar Courtyard with timber pavilions, raked gravel gardens, stepping stones, and paper lanterns',
      };

      const ai = getGeminiClient();

      const personalHooksSection = cleanHooks
        ? `\nStudent's Personal Interests, Characters, Movies & Celebrities:\n"${cleanHooks.slice(0, 600)}"\n- ACTIVELY connect each station to specific characters, creatures, heroes, movies, or celebrities from this list using memorable syllable/sound-alike wordplay!\n- Example: For waypoint "ABVON" + Transformers, connect it to Bumblebee flexing his "AB"s after he "VON" (won) a fight -> personalConnection: "Transformers · Bumblebee: 'AB' (flexing abs) + 'VON' (won the fight)", heroMotif: "mecha_bot", accentMotif: "trophy".\n- Fill 'personalConnection' on EVERY locus clearly explaining the link (e.g. "Pokemon · Pikachu: ...").`
        : `\n- Even without custom fandoms, fill 'personalConnection' with a crisp syllable/wordplay or intuitive mental bridge explaining HOW the sculpture reminds the student of the term.`;

      const prompt = `Transform the following student study material into a creative, deeply memorable 3D Architectural Memory Palace using the classical Method of Loci.

Subject: ${cleanSubject}
Architectural Environment: ${themeDescriptions[safeTheme]}
Spatial Topology: ${safeLayout}
Mnemonic Strategy: ${safeStyle} — ${styleDirectives[safeStyle]}
Target number of memory stations (loci): extract the most important ${requestedCount} distinct facts/concepts (between 4 and 12 stations depending on how many distinct ideas exist in the notes).
${personalHooksSection}

Student Study Material:
"""
${cleanMaterial.slice(0, 6000)}
"""

Rules:
1. Keep factual accuracy 100% faithful to the student's study material in 'term' and 'definition'.
2. Organize the loci logically across 2 to 4 thematic rooms (e.g. chronological stages, categories, or sequential clusters).
3. CRITICAL VISUAL ALIGNMENT: Our 3D engine literally stacks 3 recognizable objects on each pedestal: 'baseMotif' at the bottom, 'heroMotif' in the middle, and 'accentMotif' mounted on top!
   Available 40 3D motifs: ${VALID_MOTIFS.join(', ')}.
   Pop-culture/hero motifs available: mecha_bot (Transformers/robots), iron_helmet (Iron Man/armored hero), capture_orb (Pokeball/sphere), electric_totem (Pikachu/electric creature), trophy (victory/fight won), laser_blade (lightsaber/sci-fi duel), starfighter (spacecraft), microphone (singers/celebrities).
   You MUST choose 'heroMotif', 'accentMotif', and 'baseMotif' from that exact list so that the 3D sculpture VISUALLY DEPICTS the mnemonic!
4. Your 'visualScene' text MUST describe ONLY the combination of your chosen baseMotif, heroMotif, and accentMotif interacting together—using vivid natural English words (e.g., "yellow Transformer mech", "double-decker bus", "Pokéball orb", "Iron Man helmet") rather than raw underscore IDs! Never describe unrelated objects that aren't in your chosen motifs.
5. Vary 'heroMotif' across neighboring stations so consecutive sculptures look distinct in 3D space.
6. Choose rich, sophisticated museum-grade hex colors (matching the character/concept—e.g. #E6B325 yellow for Bumblebee/Pikachu, #A62626 crimson for Iron Man, etc.) — avoid harsh neon magenta/cyan.`;

      const rawText = await generateJsonWithRetry(ai, {
        contents: prompt,
        systemInstruction:
          'You are a master cognitive memory champion and classical architect who converts student study notes into unforgettable 3D Memory Palaces. Output strictly valid JSON matching the schema.',
        responseSchema: palaceResponseSchema,
      });

      const parsed = JSON.parse(rawText);

      const rawRooms = Array.isArray(parsed.rooms) && parsed.rooms.length > 0
        ? parsed.rooms.slice(0, 4)
        : [
            {
              id: 'room-1',
              name: 'Primary Hall',
              atmosphereNote: 'Quiet architectural gallery designed for focused recall.',
              accentHex: '#D4A359',
            },
          ];

      const rooms = rawRooms.map((r: Record<string, unknown>, idx: number) => ({
        id: String(r.id || `room-${idx + 1}`),
        name: String(r.name || `Chamber ${idx + 1}`),
        atmosphereNote: String(r.atmosphereNote || 'A serene chamber anchored in spatial memory.'),
        accentHex: sanitizeHex(r.accentHex, '#D4A359'),
      }));

      const roomIds = new Set(rooms.map((r: { id: string }) => r.id));
      const rawLoci = Array.isArray(parsed.loci) ? parsed.loci.slice(0, 12) : [];

      if (rawLoci.length === 0) {
        throw new Error('Could not extract study concepts from those notes. Try adding more detail.');
      }

      const loci = rawLoci.map((l: Record<string, unknown>, idx: number) => {
        const requestedRoomId = String(l.roomId || '');
        const assignedRoomId = roomIds.has(requestedRoomId)
          ? requestedRoomId
          : rooms[Math.min(rooms.length - 1, Math.floor((idx / rawLoci.length) * rooms.length))].id;

        const archetype = (VALID_ARCHETYPES as readonly string[]).includes(String(l.sculptureArchetype))
          ? String(l.sculptureArchetype)
          : VALID_ARCHETYPES[idx % VALID_ARCHETYPES.length];

        const heroMotif = (VALID_MOTIFS as readonly string[]).includes(String(l.heroMotif))
          ? String(l.heroMotif)
          : VALID_MOTIFS[idx % VALID_MOTIFS.length];

        const accentMotif = (VALID_MOTIFS as readonly string[]).includes(String(l.accentMotif))
          ? String(l.accentMotif)
          : undefined;

        const baseMotif = (VALID_MOTIFS as readonly string[]).includes(String(l.baseMotif))
          ? String(l.baseMotif)
          : undefined;

        const motion = (VALID_MOTIONS as readonly string[]).includes(String(l.motionStyle))
          ? String(l.motionStyle)
          : VALID_MOTIONS[idx % VALID_MOTIONS.length];

        const scaleNum = Number(l.scaleFactor);
        const scaleFactor = Number.isFinite(scaleNum)
          ? Math.max(0.9, Math.min(1.2, scaleNum))
          : 1.0;

        return {
          id: `locus-${Date.now()}-${idx + 1}`,
          index: idx + 1,
          roomId: assignedRoomId,
          term: String(l.term || `Concept ${idx + 1}`),
          definition: String(l.definition || ''),
          mnemonicTitle: String(l.mnemonicTitle || `Sculpture ${idx + 1}`),
          personalConnection: l.personalConnection ? String(l.personalConnection) : undefined,
          visualScene: String(l.visualScene || ''),
          sensoryCue: String(l.sensoryCue || ''),
          spatialAnchor: String(l.spatialAnchor || `Station ${idx + 1} along the main promenade.`),
          recallQuestion: String(l.recallQuestion || `What concept is anchored at station ${idx + 1}?`),
          sculptureArchetype: archetype,
          heroMotif,
          accentMotif,
          baseMotif,
          primaryColorHex: sanitizeHex(l.primaryColorHex, '#D4A359'),
          accentColorHex: sanitizeHex(l.accentColorHex, '#5FA8D3'),
          motionStyle: motion,
          scaleFactor,
          mastery: 'unseen',
        };
      });

      const palace = {
        id: `palace-${Date.now()}`,
        title: String(parsed.title || `${cleanSubject} Palace`),
        subject: cleanSubject,
        subtitle: String(parsed.subtitle || 'Custom spatial memory palace'),
        architecturalNarrative: String(
          parsed.architecturalNarrative ||
            'An interactive architectural path crafted to anchor each concept in vivid spatial memory.'
        ),
        theme: safeTheme,
        layout: safeLayout,
        mnemonicStyle: safeStyle,
        personalHooks: cleanHooks || undefined,
        createdAt: new Date().toISOString(),
        rooms,
        loci,
      };

      res.json({ palace });
    } catch (err) {
      const { status, message } = formatApiError(err);
      res.status(status).json({ error: message });
    }
  });

  app.post('/api/palace/remix-locus', async (req, res) => {
    try {
      const { palaceTitle, subject, theme, mnemonicStyle, personalHooks, locus } = req.body ?? {};
      if (!locus || !locus.term) {
        res.status(400).json({ error: 'Missing locus data to re-imagine.' });
        return;
      }

      const cleanHooks = String(personalHooks || '').trim();
      const hooksDirective = cleanHooks
        ? `Student's Personal Interests / Characters / Movies: "${cleanHooks}". Tie this new mnemonic directly to one of these characters/movies/celebrities via clear wordplay or visual action and explain the link in 'personalConnection'.`
        : `Explain clearly in 'personalConnection' how the sculpture's wordplay or symbolism encodes "${locus.term}".`;

      const ai = getGeminiClient();
      const prompt = `Re-imagine a fresh, completely different and even more unforgettable 3D mnemonic sculpture for this single study concept inside the "${palaceTitle}" (${theme} theme, ${mnemonicStyle} style).

Subject: ${subject}
Concept Term: ${locus.term}
Factual Definition: ${locus.definition}
Previous Mnemonic (do NOT repeat this idea): ${locus.mnemonicTitle} — ${locus.visualScene}
Previous Motifs (choose DIFFERENT ones): hero=${locus.heroMotif || locus.sculptureArchetype}, accent=${locus.accentMotif || 'none'}
${hooksDirective}

Our 3D engine literally stacks baseMotif (bottom), heroMotif (middle), and accentMotif (top).
Choose heroMotif, accentMotif, and baseMotif strictly from: ${VALID_MOTIFS.join(', ')}.
Make visualScene describe ONLY those chosen 3D objects interacting to vividly encode "${locus.term}".
Choose sculptureArchetype strictly from: ${VALID_ARCHETYPES.join(', ')}
Choose motionStyle strictly from: ${VALID_MOTIONS.join(', ')}`;

      const rawText = await generateJsonWithRetry(ai, {
        contents: prompt,
        systemInstruction:
          'You are a creative memory coach. Invent a fresh, vivid, memorable visual hook whose visualScene matches the exact chosen 3D motifs in strict JSON.',
        responseSchema: remixLocusSchema,
      });
      const parsed = JSON.parse(rawText);

      const archetype = (VALID_ARCHETYPES as readonly string[]).includes(String(parsed.sculptureArchetype))
        ? String(parsed.sculptureArchetype)
        : VALID_ARCHETYPES[Math.floor(Math.random() * VALID_ARCHETYPES.length)];

      const heroMotif = (VALID_MOTIFS as readonly string[]).includes(String(parsed.heroMotif))
        ? String(parsed.heroMotif)
        : VALID_MOTIFS[Math.floor(Math.random() * VALID_MOTIFS.length)];

      const accentMotif = (VALID_MOTIFS as readonly string[]).includes(String(parsed.accentMotif))
        ? String(parsed.accentMotif)
        : undefined;

      const baseMotif = (VALID_MOTIFS as readonly string[]).includes(String(parsed.baseMotif))
        ? String(parsed.baseMotif)
        : undefined;

      const motion = (VALID_MOTIONS as readonly string[]).includes(String(parsed.motionStyle))
        ? String(parsed.motionStyle)
        : 'levitate';

      res.json({
        updated: {
          mnemonicTitle: String(parsed.mnemonicTitle || locus.mnemonicTitle),
          personalConnection: parsed.personalConnection
            ? String(parsed.personalConnection)
            : locus.personalConnection,
          visualScene: String(parsed.visualScene || locus.visualScene),
          sensoryCue: String(parsed.sensoryCue || locus.sensoryCue),
          recallQuestion: String(parsed.recallQuestion || locus.recallQuestion),
          sculptureArchetype: archetype,
          heroMotif,
          accentMotif,
          baseMotif,
          primaryColorHex: sanitizeHex(parsed.primaryColorHex, locus.primaryColorHex),
          accentColorHex: sanitizeHex(parsed.accentColorHex, locus.accentColorHex),
          motionStyle: motion,
        },
      });
    } catch (err) {
      const { status, message } = formatApiError(err);
      res.status(status).json({ error: message });
    }
  });

  if (!isProduction) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Mnemos server running at http://0.0.0.0:${PORT}`);
  });
}

startServer();
