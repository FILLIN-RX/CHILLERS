'use client';

import { useCallback, useEffect, useState } from 'react';
import {
  adminGetProvidersHealth,
  type AdminProvidersHealthReport,
  type AdminSportsProviderScore,
  type AdminVodProviderScore,
} from '@/services/admin';
import { Alert, Button, Card, Space, Spin, Table, Tag, Typography } from '@/components/admin/ui';
import type { ColumnsType } from '@/components/admin/ui';
import { ReloadOutlined } from '@/components/admin/icons';

const { Title, Text } = Typography;

function formatRelative(ts?: number): string {
  if (!ts) return '—';
  const diffSec = Math.max(0, Math.round((Date.now() - ts) / 1000));
  if (diffSec < 60) return `il y a ${diffSec}s`;
  const diffMin = Math.round(diffSec / 60);
  if (diffMin < 60) return `il y a ${diffMin} min`;
  const diffHr = Math.round(diffMin / 60);
  if (diffHr < 48) return `il y a ${diffHr} h`;
  return new Date(ts).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' });
}

function ScoreBadge({ score }: { score: number }) {
  const pct = Math.round(score * 100);
  const color = pct >= 70 ? 'success' : pct >= 45 ? 'warning' : 'error';
  return <Tag color={color}>{pct}%</Tag>;
}

function vodColumns(): ColumnsType<AdminVodProviderScore> {
  return [
    {
      title: 'Source',
      dataIndex: 'source',
      render: (source: string, row) => (
        <Space size={6}>
          <strong style={{ color: '#172033' }}>{source}</strong>
          {row.cooldownUntil && row.cooldownUntil > Date.now() && (
            <Tag color="error">Cooldown</Tag>
          )}
        </Space>
      ),
    },
    {
      title: 'Score EWMA',
      dataIndex: 'score',
      width: 110,
      render: (score: number) => <ScoreBadge score={score} />,
    },
    {
      title: 'Essais',
      dataIndex: 'attempts',
      width: 85,
      render: (v: number) => v.toLocaleString('fr-FR'),
    },
    {
      title: 'Direct',
      dataIndex: 'directOk',
      width: 85,
      render: (v: number) => <span style={{ color: '#15803d', fontWeight: 600 }}>{v}</span>,
    },
    {
      title: 'Embed',
      dataIndex: 'embedOnly',
      width: 85,
    },
    {
      title: 'Échecs',
      dataIndex: 'failures',
      width: 85,
      render: (v: number) => <span style={{ color: v > 0 ? '#b91c1c' : undefined }}>{v}</span>,
    },
    {
      title: 'Latence moy.',
      dataIndex: 'avgLatencyMs',
      width: 115,
      render: (ms: number) => (ms > 0 ? `${(ms / 1000).toFixed(1)} s` : '—'),
    },
    {
      title: 'Dernier état',
      dataIndex: 'lastOutcome',
      width: 120,
      render: (outcome: AdminVodProviderScore['lastOutcome']) => {
        if (!outcome) return <Text type="secondary">Jamais sondé</Text>;
        const color = outcome === 'direct' ? 'success' : outcome === 'embed' ? 'warning' : 'error';
        return <Tag color={color}>{outcome}</Tag>;
      },
    },
    {
      title: 'Dernier OK',
      dataIndex: 'lastOkAt',
      width: 125,
      render: (ts?: number) => <Text type="secondary">{formatRelative(ts)}</Text>,
    },
    {
      title: 'Dernière erreur',
      dataIndex: 'lastError',
      render: (err?: string) => (err ? <Text type="secondary" style={{ fontSize: 12 }}>{err}</Text> : '—'),
    },
  ];
}

function sportsColumns(): ColumnsType<AdminSportsProviderScore> {
  return [
    {
      title: 'Source',
      dataIndex: 'source',
      render: (source: string) => <strong style={{ color: '#172033' }}>{source}</strong>,
    },
    {
      title: 'Score EWMA',
      dataIndex: 'score',
      width: 110,
      render: (score: number) => <ScoreBadge score={score} />,
    },
    {
      title: 'Essais',
      dataIndex: 'attempts',
      width: 90,
    },
    {
      title: 'HLS',
      dataIndex: 'hlsPlayable',
      width: 85,
      render: (v: number) => <span style={{ color: '#15803d', fontWeight: 600 }}>{v}</span>,
    },
    {
      title: 'Iframe',
      dataIndex: 'iframePlayable',
      width: 85,
    },
    {
      title: 'Jouables',
      dataIndex: 'playable',
      width: 95,
    },
    {
      title: 'Dernier état',
      dataIndex: 'lastOutcome',
      width: 120,
      render: (outcome?: AdminSportsProviderScore['lastOutcome']) => {
        if (!outcome) return <Text type="secondary">—</Text>;
        const color = outcome === 'hls' ? 'success' : outcome === 'iframe' ? 'warning' : 'error';
        return <Tag color={color}>{outcome}</Tag>;
      },
    },
    {
      title: 'Dernier OK',
      dataIndex: 'lastOkAt',
      width: 125,
      render: (ts?: number) => <Text type="secondary">{formatRelative(ts)}</Text>,
    },
    {
      title: 'Dernier KO',
      dataIndex: 'lastKoAt',
      width: 125,
      render: (ts?: number) => <Text type="secondary">{formatRelative(ts)}</Text>,
    },
  ];
}

export default function AdminProvidersHealthPage() {
  const [report, setReport] = useState<AdminProvidersHealthReport | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(() => {
    setLoading(true);
    setError('');
    adminGetProvidersHealth()
      .then((res) => {
        if (res.success && res.data) {
          setReport(res.data);
          setError('');
        } else {
          setError(res.message || 'Impossible de charger la santé des providers.');
        }
      })
      .catch((err) => {
        setError(err instanceof Error ? err.message : 'Erreur réseau');
      })
      .finally(() => {
        setLoading(false);
      });
  }, []);

  useEffect(() => {
    let active = true;
    adminGetProvidersHealth()
      .then((res) => {
        if (!active) return;
        if (res.success && res.data) {
          setReport(res.data);
          setError('');
        } else {
          setError(res.message || 'Impossible de charger la santé des providers.');
        }
      })
      .catch((err) => {
        if (!active) return;
        setError(err instanceof Error ? err.message : 'Erreur réseau');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  return (
    <div style={{ maxWidth: 1200, display: 'flex', flexDirection: 'column', gap: 18 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
        <div>
          <Title level={3} style={{ margin: 0 }}>Santé des providers (EWMA)</Title>
          <Text type="secondary">
            Fiabilité temps réel des sources VOD, hébergeurs embed et flux sport (moyenne exponentielle α = 0,2).
          </Text>
        </div>
        <Button icon={<ReloadOutlined />} loading={loading} onClick={() => void load()}>
          Actualiser
        </Button>
      </div>

      {error && <Alert type="warning" showIcon message={error} />}

      {loading && !report ? (
        <div style={{ padding: 48, display: 'grid', placeItems: 'center' }}>
          <Spin />
        </div>
      ) : report ? (
        <>
          <Card title="Providers VOD" size="small">
            <Table
              rowKey="source"
              size="small"
              pagination={false}
              dataSource={report.vodProviders}
              columns={vodColumns()}
              scroll={{ x: 860 }}
            />
          </Card>

          <Card title="Hébergeurs vidéo (DirectScraper)" size="small">
            <Table
              rowKey="source"
              size="small"
              pagination={false}
              dataSource={report.hosts}
              columns={vodColumns()}
              scroll={{ x: 860 }}
            />
          </Card>

          <Card title="Providers Sport / Live" size="small">
            <Table
              rowKey="source"
              size="small"
              pagination={false}
              dataSource={report.sportsProviders}
              columns={sportsColumns()}
              scroll={{ x: 760 }}
            />
          </Card>
        </>
      ) : null}
    </div>
  );
}
