import React from 'react';
import { BookOpen, CheckCircle2, FileSignature, Heart, PartyPopper, ThumbsUp } from 'lucide-react';
import type { ThemeTone } from '../../tokens/tokens';
import { cn } from '../../utils/cn';
import { Badge } from '../Badge/Badge';
import { Button } from '../Button/Button';

export interface SocialAndWikiCardProps {
  kind: 'SocialPost' | 'WikiArticle' | 'ESignPacket';
  title: string;
  category: string;
  authorOrMeta: string;
  timestampLabel: string;
  body: string;
  status?: string;
  celebrateCount?: number;
  likeCount?: number;
  helpfulCount?: number;
  onCelebrate?: () => void;
  onLike?: () => void;
  onMarkHelpful?: () => void;
  primaryActionLabel?: string;
  onPrimaryAction?: () => void;
  className?: string;
}

function getTone(kind: SocialAndWikiCardProps['kind'], status?: string): ThemeTone {
  if (kind === 'ESignPacket') {
    if (status === 'Signed') return 'success';
    if (status === 'Declined') return 'danger';
    return 'warning';
  }
  if (kind === 'SocialPost') return 'primary';
  return 'info';
}

export const SocialAndWikiCard: React.FC<SocialAndWikiCardProps> = ({
  kind,
  title,
  category,
  authorOrMeta,
  timestampLabel,
  body,
  status,
  celebrateCount = 0,
  likeCount = 0,
  helpfulCount = 0,
  onCelebrate,
  onLike,
  onMarkHelpful,
  primaryActionLabel,
  onPrimaryAction,
  className,
}) => {
  const tone = getTone(kind, status);

  return (
    <div className={cn('card h-100', className)}>
      <div className="card-body d-flex flex-column gap-3">
        <div className="d-flex align-items-start justify-content-between gap-2">
          <div className="min-w-0">
            <div className="fw-semibold">{title}</div>
            <div className="small" style={{ color: 'var(--fg-2)' }}>
              {authorOrMeta} · {timestampLabel}
            </div>
          </div>
          <div className="d-flex align-items-center gap-2 flex-shrink-0">
            <Badge variant="subtle" tone={tone} pill>
              {kind === 'SocialPost' ? (
                <>
                  <PartyPopper size={11} className="me-1" />
                  {category}
                </>
              ) : kind === 'WikiArticle' ? (
                <>
                  <BookOpen size={11} className="me-1" />
                  {category}
                </>
              ) : (
                <>
                  <FileSignature size={11} className="me-1" />
                  {category}
                </>
              )}
            </Badge>
            {status && (
              <Badge variant="subtle" tone={tone} pill>
                {status}
              </Badge>
            )}
          </div>
        </div>

        <div className="small" style={{ color: 'var(--fg-2)' }}>
          {body}
        </div>

        <div className="d-flex flex-wrap align-items-center justify-content-between gap-2 mt-auto pt-1">
          <div className="d-flex flex-wrap gap-2">
            {onCelebrate && (
              <Button size="xs" variant="outline" tone="primary" onClick={onCelebrate}>
                <PartyPopper size={12} className="me-1" />
                Celebrate ({celebrateCount})
              </Button>
            )}
            {onLike && (
              <Button size="xs" variant="subtle" tone="secondary" onClick={onLike}>
                <Heart size={12} className="me-1" />
                Appreciate ({likeCount})
              </Button>
            )}
            {onMarkHelpful && (
              <Button size="xs" variant="outline" tone="info" onClick={onMarkHelpful}>
                <ThumbsUp size={12} className="me-1" />
                Helpful ({helpfulCount})
              </Button>
            )}
          </div>
          {onPrimaryAction && primaryActionLabel && (
            <Button size="xs" tone="success" onClick={onPrimaryAction}>
              <CheckCircle2 size={12} className="me-1" />
              {primaryActionLabel}
            </Button>
          )}
        </div>
      </div>
    </div>
  );
};
