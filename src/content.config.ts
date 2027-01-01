import { defineCollection, reference } from 'astro:content';
import { file, glob } from 'astro/loaders';
import { z } from 'astro/zod';

/** Every sentence a reader sees exists in both languages, or the build fails. */
const text = z.object({ ru: z.string().min(1), en: z.string().min(1) });
const named = z.object({ name: z.string(), text });

const sources = defineCollection({
	loader: file('src/content/sources.json'),
	schema: z.object({
		title: text,
		url: z.url(),
		updated: z.string().nullable(),
		access: z.enum(['full', 'snippet']),
		note: z.string(),
	}),
});

const dolls = defineCollection({
	loader: glob({ pattern: '**/*.json', base: './src/content/dolls' }),
	schema: z.object({
		name: z.string(),
		/** Numeric id used by the game client and by preset codes. */
		gameId: z.number().int(),
		element: z.string(),
		class: z.string(),
		weaponType: z.string(),
		summary: text,
		tips: z.array(text),
		skills: z.array(
			z.object({
				id: z.string(),
				name: z.string(),
				kind: z.enum(['basic', 'active', 'ultimate', 'passive']),
				/** Who the skill hits. Drives the trigger counter in rotations. */
				hit: z.enum(['targeted', 'aoe', 'none']),
				text,
				icon: z.string(),
				/** Slot in preset codes, only when it differs from the usual one. See scripts/check-presets.mjs. */
				slot: z.number().int().optional(),
			}),
		),
		vertebrae: z.array(z.object({ level: z.number().int().min(1).max(6), text })),
		keys: z.object({
			fixed: z.array(named).length(3),
			alternatives: z.array(named),
			common: named,
			expansion: named.optional(),
		}),
		weapons: z.array(text).min(1),
		attachments: text,
		substats: text,
		presets: z.array(
			z.object({ level: z.number().int().min(0).max(6), code: z.string(), source: reference('sources').optional(), note: text.optional(), untested: z.boolean().default(false) }),
		),
		sources: z.array(reference('sources')).min(1),
	}),
});

const teams = defineCollection({
	loader: glob({ pattern: '**/*.json', base: './src/content/teams' }),
	schema: z.object({
		name: z.string(),
		element: z.string(),
		/** Battle the guide is for, such as a boss fight. */
		mode: text,
		summary: text,
		updated: z.string(),
		/** Label and place on the game page. A regular team is reachable only from its dolls and other guides. */
		kind: z.enum(['top', 'author', 'regular']),
		/** Main damage dealer, large and in the centre of the team card. */
		lead: reference('dolls'),
		/** Listed in action order. */
		members: z.array(
			z.object({
				doll: reference('dolls'),
				investment: z.string().regex(/^V[0-6]$/),
				role: text,
				/** One sentence: why she is here and why at this place in the order. */
				why: text,
				/** Set when the place in the order is not confirmed. */
				evidence: z.enum(['guide', 'inference', 'untested']).optional(),
				/** Build advice that only matters in this team. */
				tips: z.array(text).default([]),
			}),
		),
		/** Doll whose follow-ups are triggered by allied targeted attacks. */
		counter: z.object({ doll: reference('dolls'), min: z.number() }).optional(),
		rotations: z.array(
			z.object({
				id: z.string(),
				/** guide = stated by a source; inference = derived from skill text; untested = check in game */
				evidence: z.enum(['guide', 'inference', 'untested']),
				/** One entry per turn: doll id -> skill ids in cast order. */
				turns: z.array(z.record(z.string(), z.array(z.string()))),
			}),
		),
	}).refine((team) => team.members.some((m) => m.doll.id === team.lead.id), { path: ['lead'], message: 'lead is not one of the members' }),
});

/** Prose. Team guides live at <lang>/<game>/teams/<team>.mdx and pair with the team JSON of the same name. */
const guides = defineCollection({
	loader: glob({ pattern: '**/*.mdx', base: './src/content/guides' }),
	schema: z.object({ title: z.string(), description: z.string() }),
});

/** One file per game. Feeds the pop-ups on terms and the list on the basics page. */
const glossary = defineCollection({
	loader: glob({ pattern: '*.json', base: './src/content/glossary' }),
	schema: z.object({
		terms: z.array(
			z.object({
				id: z.string().regex(/^[a-z0-9-]+$/),
				group: text,
				title: text,
				/** Exact spellings to turn into links, case-sensitive. */
				match: z.object({ ru: z.array(z.string()).min(1), en: z.array(z.string()).min(1) }),
				text,
			}),
		),
	}),
});

export const collections = { sources, dolls, teams, guides, glossary };
