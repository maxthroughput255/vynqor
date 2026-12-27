import React, { useMemo, useState } from 'react';
import { ChevronRight } from 'lucide-react';
import type { ThemeTone } from '../../tokens/tokens';
import { cn } from '../../utils/cn';
import { Avatar, type AvatarStatus } from '../Avatar/Avatar';
import { Badge } from '../Badge/Badge';
import { Button } from '../Button/Button';
import { EmptyState } from '../Feedback/EmptyAndSkeleton';

export interface OrgNodeData {
  id: string;
  name: string;
  role: string;
  department: string;
  employeeId?: string;
  location?: string;
  email?: string;
  avatarSrc?: string;
  initials?: string;
  status?: AvatarStatus;
  tone?: ThemeTone;
  children?: OrgNodeData[];
}

export type OrgViewMode = 'chart' | 'tree';

export interface OrgChartProps {
  /** Root node(s) of the employee hierarchy */
  data: OrgNodeData | OrgNodeData[];
  /** Controlled or initial layout mode */
  view?: OrgViewMode;
  defaultView?: OrgViewMode;
  onViewChange?: (view: OrgViewMode) => void;
  /** Selected employee ID */
  selectedId?: string;
  /** Called when an employee node is clicked */
  onSelectNode?: (node: OrgNodeData) => void;
  /** Optional header title */
  title?: React.ReactNode;
  /** Optional subtitle */
  subtitle?: React.ReactNode;
  /** Shows toolbar with search, Expand/Collapse All, and Chart/Tree toggle */
  showToolbar?: boolean;
  /** Default depth expanded on initial mount (default 2) */
  defaultExpandDepth?: number;
  className?: string;
}

function collectExpandableIds(nodes: OrgNodeData[], maxDepth: number, depth = 0): string[] {
  const ids: string[] = [];
  for (const node of nodes) {
    if (node.children && node.children.length > 0 && depth < maxDepth) {
      ids.push(node.id);
      ids.push(...collectExpandableIds(node.children, maxDepth, depth + 1));
    }
  }
  return ids;
}

function collectAllExpandableIds(nodes: OrgNodeData[]): string[] {
  const ids: string[] = [];
  for (const node of nodes) {
    if (node.children && node.children.length > 0) {
      ids.push(node.id);
      ids.push(...collectAllExpandableIds(node.children));
    }
  }
  return ids;
}

function countDescendants(node: OrgNodeData): number {
  if (!node.children || node.children.length === 0) return 0;
  return node.children.reduce((acc, child) => acc + 1 + countDescendants(child), 0);
}

function filterTree(nodes: OrgNodeData[], query: string): OrgNodeData[] {
  if (!query) return nodes;
  const q = query.toLowerCase();
  const result: OrgNodeData[] = [];
  for (const node of nodes) {
    const filteredChildren = node.children ? filterTree(node.children, query) : [];
    const selfMatch =
      node.name.toLowerCase().includes(q) ||
      node.role.toLowerCase().includes(q) ||
      node.department.toLowerCase().includes(q) ||
      (node.employeeId?.toLowerCase().includes(q) ?? false);

    if (selfMatch || filteredChildren.length > 0) {
      result.push({
        ...node,
        children: filteredChildren.length > 0 ? filteredChildren : node.children,
      });
    }
  }
  return result;
}

function getInitials(name: string, provided?: string): string {
  if (provided) return provided;
  return name
    .split(' ')
    .map((p) => p[0])
    .slice(0, 2)
    .join('')
    .toUpperCase();
}

export const OrgChart: React.FC<OrgChartProps> = ({
  data,
  view: controlledView,
  defaultView = 'chart',
  onViewChange,
  selectedId,
  onSelectNode,
  title = 'Organization Hierarchy',
  subtitle,
  showToolbar = true,
  defaultExpandDepth = 2,
  className,
}) => {
  const roots = useMemo(() => (Array.isArray(data) ? data : [data]), [data]);
  const [internalView, setInternalView] = useState<OrgViewMode>(defaultView);
  const [search, setSearch] = useState('');
  const [expandedIds, setExpandedIds] = useState<Set<string>>(
    () => new Set(collectExpandableIds(roots, defaultExpandDepth))
  );

  const activeView = controlledView ?? internalView;

  const setView = (next: OrgViewMode) => {
    if (controlledView === undefined) setInternalView(next);
    onViewChange?.(next);
  };

  const toggleExpand = (id: string) => {
    setExpandedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const expandAll = () => setExpandedIds(new Set(collectAllExpandableIds(roots)));
  const collapseAll = () => setExpandedIds(new Set());

  const visibleRoots = useMemo(
    () => filterTree(roots, search.trim()),
    [roots, search]
  );

  const effectiveExpanded = useMemo(() => {
    if (search.trim()) {
      return new Set(collectAllExpandableIds(visibleRoots));
    }
    return expandedIds;
  }, [search, visibleRoots, expandedIds]);

  const renderChartNode = (node: OrgNodeData): React.ReactNode => {
    const children = node.children ?? [];
    const hasChildren = children.length > 0;
    const isExpanded = effectiveExpanded.has(node.id);
    const isSelected = selectedId === node.id;
    const totalTeam = countDescendants(node);
    const tone = node.tone ?? 'primary';

    return (
      <div key={node.id} className="d-flex flex-column align-items-center">
        <div
          role="button"
          tabIndex={0}
          onClick={() => onSelectNode?.(node)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              onSelectNode?.(node);
            }
          }}
          className={cn('card text-start position-relative', isSelected && 'theme-primary')}
          style={{
            width: '15.25rem',
            cursor: onSelectNode ? 'pointer' : 'default',
            borderColor: isSelected ? 'var(--primary-bg)' : 'var(--border-color)',
            boxShadow: isSelected ? '0 0 0 2px var(--primary-focus-ring)' : 'var(--box-shadow-xs)',
            backgroundColor: isSelected ? 'var(--primary-bg-subtle)' : 'var(--bg-body)',
          }}
        >
          <div className="card-body p-3 d-flex flex-column gap-2">
            <div className="d-flex align-items-center gap-2">
              <Avatar
                src={node.avatarSrc}
                initials={getInitials(node.name, node.initials)}
                alt={node.name}
                size="md"
                tone={tone}
                status={node.status}
              />
              <div className="min-w-0 flex-grow-1">
                <div className="fw-bold small text-truncate">{node.name}</div>
                <div className="text-truncate" style={{ fontSize: '0.75rem', color: 'var(--fg-2)' }}>
                  {node.role}
                </div>
              </div>
            </div>

            <div className="d-flex align-items-center justify-content-between gap-2">
              <Badge variant="subtle" tone={tone} pill>
                {node.department}
              </Badge>
              {hasChildren && (
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    toggleExpand(node.id);
                  }}
                  aria-expanded={isExpanded}
                  className="btn-subtle btn-xs theme-secondary rounded-pill px-2"
                  title={isExpanded ? 'Collapse direct reports' : 'Expand direct reports'}
                >
                  {isExpanded ? '−' : '+'} {children.length}
                  {totalTeam > children.length ? ` (${totalTeam})` : ''}
                </button>
              )}
            </div>
          </div>
        </div>

        {hasChildren && isExpanded && (
          <div className="d-flex flex-column align-items-center">
            {/* Vertical stem down from parent */}
            <div style={{ width: '2px', height: '1.25rem', backgroundColor: 'var(--border-emphasized)' }} />

            <div className="d-flex align-items-start justify-content-center">
              {children.map((child, idx) => {
                const isFirst = idx === 0;
                const isLast = idx === children.length - 1;
                const isOnly = children.length === 1;

                return (
                  <div key={child.id} className="d-flex flex-column align-items-center px-2">
                    {/* Horizontal branch bar + vertical drop to child */}
                    <div className="position-relative w-100" style={{ height: '1.25rem' }}>
                      {!isOnly && (
                        <div
                          style={{
                            position: 'absolute',
                            top: 0,
                            left: isFirst ? '50%' : 0,
                            right: isLast ? '50%' : 0,
                            height: '2px',
                            backgroundColor: 'var(--border-emphasized)',
                          }}
                        />
                      )}
                      <div
                        style={{
                          position: 'absolute',
                          top: 0,
                          left: '50%',
                          transform: 'translateX(-50%)',
                          width: '2px',
                          height: '100%',
                          backgroundColor: 'var(--border-emphasized)',
                        }}
                      />
                    </div>

                    {renderChartNode(child)}
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>
    );
  };

  const renderTreeNode = (node: OrgNodeData, depth = 0): React.ReactNode => {
    const children = node.children ?? [];
    const hasChildren = children.length > 0;
    const isExpanded = effectiveExpanded.has(node.id);
    const isSelected = selectedId === node.id;
    const totalTeam = countDescendants(node);
    const tone = node.tone ?? 'primary';

    return (
      <li key={node.id} role="treeitem" aria-expanded={hasChildren ? isExpanded : undefined}>
        <div
          role="button"
          tabIndex={0}
          onClick={() => onSelectNode?.(node)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              onSelectNode?.(node);
            }
          }}
          className={cn(
            'd-flex flex-wrap align-items-center justify-content-between gap-2 px-3 py-2 rounded-3 mb-1',
            isSelected && 'theme-primary'
          )}
          style={{
            cursor: 'pointer',
            backgroundColor: isSelected ? 'var(--theme-bg-subtle)' : 'var(--bg-body)',
            border: isSelected ? '1px solid var(--theme-border)' : '1px solid var(--border-subtle)',
          }}
        >
          <div className="d-flex align-items-center gap-2 min-w-0">
            {hasChildren ? (
              <button
                type="button"
                aria-label={isExpanded ? `Collapse ${node.name}` : `Expand ${node.name}`}
                onClick={(e) => {
                  e.stopPropagation();
                  toggleExpand(node.id);
                }}
                className="btn-text btn-xs btn-icon theme-secondary"
              >
                <ChevronRight
                  size={14}
                  strokeWidth={2}
                  aria-hidden="true"
                  style={{
                    transform: isExpanded ? 'rotate(90deg)' : 'rotate(0deg)',
                    transition: 'transform 150ms ease',
                  }}
                />
              </button>
            ) : (
              <span style={{ width: '1.5rem', display: 'inline-block' }} />
            )}

            <Avatar
              src={node.avatarSrc}
              initials={getInitials(node.name, node.initials)}
              alt={node.name}
              size="sm"
              tone={tone}
              status={node.status}
            />

            <div className="min-w-0">
              <div className="d-flex align-items-center gap-2 flex-wrap">
                <span className="fw-semibold small">{node.name}</span>
                {node.employeeId && (
                  <span style={{ fontSize: '0.75rem', color: 'var(--fg-3)' }}>
                    {node.employeeId}
                  </span>
                )}
              </div>
              <div className="small" style={{ color: 'var(--fg-2)' }}>
                {node.role}
                {node.location ? ` · ${node.location}` : ''}
              </div>
            </div>
          </div>

          <div className="d-flex align-items-center gap-2">
            <Badge variant="subtle" tone={tone} pill>
              {node.department}
            </Badge>
            {hasChildren && (
              <Badge variant="outline" tone="secondary" pill>
                {children.length} direct{totalTeam > children.length ? ` · ${totalTeam} total` : ''}
              </Badge>
            )}
          </div>
        </div>

        {hasChildren && isExpanded && (
          <ul
            role="group"
            className="list-unstyled ms-4 ps-3 mb-2"
            style={{ borderLeft: '2px solid var(--border-color)' }}
          >
            {children.map((child) => renderTreeNode(child, depth + 1))}
          </ul>
        )}
      </li>
    );
  };

  return (
    <div className={cn('card', className)}>
      {(title || subtitle || showToolbar) && (
        <div className="card-header d-flex flex-wrap align-items-center justify-content-between gap-2">
          <div>
            {title && <div className="fw-bold">{title}</div>}
            {subtitle && (
              <div className="small" style={{ color: 'var(--fg-3)' }}>
                {subtitle}
              </div>
            )}
          </div>

          {showToolbar && (
            <div className="d-flex flex-wrap align-items-center gap-2 ms-auto">
              <input
                type="search"
                className="form-control form-control-sm ocean-search-input"
                placeholder="Search name, role, dept..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                aria-label="Search organization"
              />
              <div className="btn-group" role="group" aria-label="Hierarchy actions">
                <Button size="xs" variant="subtle" tone="secondary" onClick={expandAll}>
                  Expand All
                </Button>
                <Button size="xs" variant="subtle" tone="secondary" onClick={collapseAll}>
                  Collapse
                </Button>
              </div>
              <div className="btn-group" role="group" aria-label="Hierarchy view mode">
                <Button
                  size="xs"
                  variant={activeView === 'chart' ? 'solid' : 'outline'}
                  tone="primary"
                  onClick={() => setView('chart')}
                >
                  Org Chart
                </Button>
                <Button
                  size="xs"
                  variant={activeView === 'tree' ? 'solid' : 'outline'}
                  tone="primary"
                  onClick={() => setView('tree')}
                >
                  Tree View
                </Button>
              </div>
            </div>
          )}
        </div>
      )}

      <div className="card-body">
        {visibleRoots.length === 0 ? (
          <EmptyState
            title="No matching team members"
            description={`No employees matched "${search}".`}
            actions={
              <Button size="sm" variant="outline" onClick={() => setSearch('')}>
                Reset Search
              </Button>
            }
          />
        ) : activeView === 'chart' ? (
          <div className="overflow-auto py-3">
            <div className="d-inline-flex justify-content-center min-w-100 gap-4">
              {visibleRoots.map((root) => renderChartNode(root))}
            </div>
          </div>
        ) : (
          <ul role="tree" className="list-unstyled mb-0">
            {visibleRoots.map((root) => renderTreeNode(root))}
          </ul>
        )}
      </div>
    </div>
  );
};
