import mongoose, { Schema, Document } from 'mongoose';

export type VodEntityKind = 'provider' | 'host';
export type VodProviderOutcome = 'direct' | 'embed' | 'fail';

/**
 * Fiabilité observée d'un provider VOD ou d'un hébergeur (Uqload, Vidzy, VOE…).
 * Même principe EWMA que `SportsProviderStat` : ne stocke aucun lien signé,
 * uniquement des compteurs et la latence moyenne.
 */
export interface IVodProviderStat extends Document {
  kind: VodEntityKind;
  source: string;
  ewma: number;
  avgLatencyMs: number;
  attempts: number;
  directOk: number;
  embedOnly: number;
  failures: number;
  lastOutcome?: VodProviderOutcome;
  lastError?: string;
  lastAttemptAt?: Date;
  lastOkAt?: Date;
  lastKoAt?: Date;
}

const VodProviderStatSchema: Schema = new Schema(
  {
    kind: { type: String, enum: ['provider', 'host'], required: true },
    source: { type: String, required: true },
    ewma: { type: Number, default: 0.5 },
    avgLatencyMs: { type: Number, default: 0 },
    attempts: { type: Number, default: 0 },
    directOk: { type: Number, default: 0 },
    embedOnly: { type: Number, default: 0 },
    failures: { type: Number, default: 0 },
    lastOutcome: { type: String, enum: ['direct', 'embed', 'fail'] },
    lastError: { type: String },
    lastAttemptAt: { type: Date },
    lastOkAt: { type: Date },
    lastKoAt: { type: Date },
  },
  { collection: 'vod_provider_stats' },
);

VodProviderStatSchema.index({ kind: 1, source: 1 }, { unique: true });

export default mongoose.models.VodProviderStat ||
  mongoose.model<IVodProviderStat>('VodProviderStat', VodProviderStatSchema);
