import {z} from 'zod';
import {outcomeStages,outcomeKeys,outcomeStatuses,outcomeReasons} from './outcomes.js';
const text=z.string().max(300), url=z.string().url().max(2048);
const discoverySource=z.object({url,title:text,excerpt:z.string().max(500),sourceType:text,status:z.literal('unverified_lead'),label:text,match:text}).strict();
const discoverySection=z.object({id:z.enum(['career','education','publications','social']),title:text,sources:z.array(discoverySource).max(3),candidates:z.array(discoverySource).max(5),error:text.optional()}).strict();
export const lead=z.object({url,title:text,excerpt:z.string().max(500),sourceType:text,status:z.literal('unverified_lead')}).strict();
const identityLink=z.object({sourceUrl:url,recordId:text,relation:z.literal('record_links_exact_account'),account:url,recordPath:text,sourceType:text,quote:z.string().max(220).optional(),aliases:z.array(z.string().max(160)).max(8).optional(),retrievedAt:z.string().datetime().optional()}).strict();
export const identity=z.object({state:z.enum(['matched','possible_match','unresolved','conflicting_evidence']),recordIds:z.array(text).max(100),evidence:z.array(identityLink).max(100),explanation:text}).strict();
export const credential=z.object({id:text,type:z.enum(['education','experience','publication']),title:text,institution:text,field:text,start:text,end:text,originalWork:z.boolean().optional(),
  evidenceKind:z.literal('biography_quote').optional(),quote:z.string().min(20).max(380).optional(),retrievedAt:z.string().datetime().optional(),
  url,sourceType:z.enum(['institutional','self_reported','original_work']),recordId:text,recordPath:text,identityEvidence:z.array(identityLink).max(100),
  status:z.enum(['institutionally_supported','source_supported','self_reported','unverified_lead','conflicting'])}).strict();
export const topic=z.object({state:z.enum(['documented_overlap','documented_related','documented_other_field','insufficient_evidence']),credentialIds:z.array(text).max(80),explanation:text,subject:text,hint:text,origin:z.enum(['user_supplied','unselected']),taxonomyVersion:z.literal('fields-v1').optional()}).strict();
export const report=z.object({mode:z.literal('expertise'),status:z.literal('inconclusive'),name:text,identity,topic,summaryMode:z.enum(['deterministic','deterministic_fallback','ollama_validated']),model:z.string().max(40),
  outcomes:z.array(z.object({stage:z.enum(outcomeStages),key:z.enum(outcomeKeys),status:z.enum(outcomeStatuses),reason:z.enum(outcomeReasons).optional(),count:z.number().int().min(0).max(100),url:url.optional()}).strict()).max(16).optional(),
  overview:z.array(z.object({text:z.string().max(240),urls:z.array(url).max(20)}).strict()).length(4).optional(),
  sections:z.array(discoverySection).max(4).optional(),
  statements:z.array(z.object({id:z.enum(['identity','education','experience','topic']),text:z.string().max(180),urls:z.array(url).max(20)}).strict()).length(4),summary:z.string().max(800),
  credentials:z.array(credential).max(80),sources:z.array(z.object({url,title:text,sourceType:text,retrievedAt:text}).strict()).max(20),leads:z.array(lead).max(24),limitations:z.array(text).max(25),partial:z.boolean()}).strict();
