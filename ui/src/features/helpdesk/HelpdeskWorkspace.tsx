import { useMemo, useState } from 'react';
import { Pin, Trash2 } from 'lucide-react';
import {
  Badge,
  Button,
  Card,
  Checkbox,
  EmptyState,
  FilterBar,
  HelpdeskTicketCard,
  Modal,
  SelectField,
  SocialAndWikiCard,
  StatCard,
  Tabs,
  TextField,
} from '@oceanslate/ui';
import {
  getApiErrorMessage,
  useCreateAnnouncementMutation,
  useCreateHrTicketMutation,
  useCreateHrWikiArticleMutation,
  useDeleteAnnouncementMutation,
  useGetAnnouncementsQuery,
  useGetHrTicketsQuery,
  useGetHrWikiArticlesQuery,
  useUpdateHrTicketMutation,
  useVoteWikiHelpfulMutation,
  type HrTicketDto,
} from '../../store/hrmsApi';
import { useAppDispatch } from '../../store/hooks';
import { showToast } from '../../store/uiSlice';

interface HelpdeskWorkspaceProps {
  canManageHelpdesk: boolean;
}

export function HelpdeskWorkspace({
  canManageHelpdesk,
}: HelpdeskWorkspaceProps) {
  const dispatch = useAppDispatch();
  const [activeTab, setActiveTab] = useState<'tickets' | 'wiki' | 'announcements'>('tickets');
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [wikiSearch, setWikiSearch] = useState('');
  const [wikiCategory, setWikiCategory] = useState('All');
  const [wikiModalOpen, setWikiModalOpen] = useState(false);
  const [wikiForm, setWikiForm] = useState({
    title: '',
    category: 'Leave & Time Off',
    summary: '',
    contentBody: '',
  });

  const [newTicketOpen, setNewTicketOpen] = useState(false);
  const [ticketForm, setTicketForm] = useState({
    title: '',
    category: 'Payroll',
    priority: 'Normal',
    description: '',
  });

  const [triageTarget, setTriageTarget] = useState<HrTicketDto | null>(null);
  const [triageForm, setTriageForm] = useState({
    status: 'InProgress',
    resolutionNote: '',
  });

  const [announcementOpen, setAnnouncementOpen] = useState(false);
  const [announcementForm, setAnnouncementForm] = useState({
    title: '',
    category: 'Company News',
    body: '',
    isPinned: false,
  });

  const { data: tickets = [], isLoading: loadingTickets } = useGetHrTicketsQuery();
  const { data: announcements = [] } = useGetAnnouncementsQuery();
  const { data: wikiArticles = [] } = useGetHrWikiArticlesQuery({ search: wikiSearch, category: wikiCategory });
  const [createTicket, { isLoading: creatingTicket }] = useCreateHrTicketMutation();
  const [updateTicket, { isLoading: updatingTicket }] = useUpdateHrTicketMutation();
  const [createAnnouncement, { isLoading: publishingAnnouncement }] = useCreateAnnouncementMutation();
  const [deleteAnnouncement] = useDeleteAnnouncementMutation();
  const [createWikiArticle, { isLoading: publishingWiki }] = useCreateHrWikiArticleMutation();
  const [voteWikiHelpful] = useVoteWikiHelpfulMutation();

  const handlePublishWiki = async () => {
    if (!wikiForm.title.trim() || !wikiForm.contentBody.trim()) return;
    try {
      await createWikiArticle(wikiForm).unwrap();
      setWikiModalOpen(false);
      setWikiForm({ title: '', category: 'Leave & Time Off', summary: '', contentBody: '' });
      dispatch(showToast({ title: 'Article Published', body: 'Added article to HR Policy Wiki.', tone: 'success' }));
    } catch (err) {
      dispatch(showToast({ title: 'Publish Failed', body: getApiErrorMessage(err), tone: 'danger' }));
    }
  };

  const filteredTickets = useMemo(() => {
    const q = search.trim().toLowerCase();
    return tickets.filter((t) => {
      if (statusFilter !== 'All' && t.status !== statusFilter) return false;
      if (!q) return true;
      return (
        t.ticketNumber.toLowerCase().includes(q) ||
        t.title.toLowerCase().includes(q) ||
        t.requesterName.toLowerCase().includes(q) ||
        t.category.toLowerCase().includes(q)
      );
    });
  }, [tickets, statusFilter, search]);

  const openCount = tickets.filter((t) => t.status === 'Open' || t.status === 'InProgress').length;
  const resolvedCount = tickets.filter((t) => t.status === 'Resolved' || t.status === 'Closed').length;

  const handleSubmitTicket = async () => {
    try {
      await createTicket(ticketForm).unwrap();
      setNewTicketOpen(false);
      setTicketForm({ title: '', category: 'Payroll', priority: 'Normal', description: '' });
      dispatch(
        showToast({
          title: 'Request Submitted',
          body: 'Your HR support ticket has been logged.',
          tone: 'success',
        })
      );
    } catch (err) {
      dispatch(
        showToast({
          title: 'Unable to Submit Ticket',
          body: getApiErrorMessage(err, 'Check ticket subject and details.'),
          tone: 'danger',
        })
      );
    }
  };

  const handleUpdateTicket = async () => {
    if (!triageTarget) return;
    try {
      await updateTicket({
        id: triageTarget.id,
        status: triageForm.status,
        resolutionNote: triageForm.resolutionNote,
      }).unwrap();
      setTriageTarget(null);
      dispatch(
        showToast({
          title: 'Ticket Updated',
          body: `Updated ${triageTarget.ticketNumber} and notified requester.`,
          tone: 'success',
        })
      );
    } catch (err) {
      dispatch(
        showToast({
          title: 'Update Failed',
          body: getApiErrorMessage(err, 'Unable to update ticket.'),
          tone: 'danger',
        })
      );
    }
  };

  const handlePublishAnnouncement = async () => {
    try {
      await createAnnouncement(announcementForm).unwrap();
      setAnnouncementOpen(false);
      setAnnouncementForm({ title: '', category: 'Company News', body: '', isPinned: false });
      dispatch(
        showToast({
          title: 'Announcement Published',
          body: 'Your company update is now visible across the workspace.',
          tone: 'success',
        })
      );
    } catch (err) {
      dispatch(
        showToast({
          title: 'Publish Failed',
          body: getApiErrorMessage(err, 'Unable to publish announcement.'),
          tone: 'danger',
        })
      );
    }
  };

  return (
    <div className="d-flex flex-column gap-4">
      <div className="row g-3">
        <div className="col-12 md:col-4">
          <StatCard
            label="Open & Active Tickets"
            value={openCount}
            helperText="Requests in queue"
            tone={openCount > 0 ? 'warning' : 'success'}
          />
        </div>
        <div className="col-12 md:col-4">
          <StatCard label="Resolved Requests" value={resolvedCount} helperText="Completed inquiries" tone="success" />
        </div>
        <div className="col-12 md:col-4">
          <StatCard
            label="Company Announcements"
            value={announcements.length}
            helperText={`${announcements.filter((a) => a.isPinned).length} pinned updates`}
            tone="primary"
          />
        </div>
      </div>

      <div className="d-flex flex-wrap justify-content-end gap-2">
        {canManageHelpdesk && (
          <>
            <Button size="sm" variant="outline" tone="secondary" onClick={() => setWikiModalOpen(true)}>
              + Publish Wiki Article
            </Button>
            <Button size="sm" variant="outline" tone="secondary" onClick={() => setAnnouncementOpen(true)}>
              + Publish Announcement
            </Button>
          </>
        )}
        <Button size="sm" variant="solid" tone="primary" onClick={() => setNewTicketOpen(true)}>
          + New HR Request
        </Button>
      </div>

      <Tabs
        activeId={activeTab}
        onTabChange={(id) => setActiveTab(id as 'tickets' | 'wiki' | 'announcements')}
        items={[
          {
            id: 'tickets',
            label: `Support Tickets (${tickets.length})`,
            content: (
              <div className="d-flex flex-column gap-3 pt-3">
                <FilterBar
                  searchValue={search}
                  onSearchChange={setSearch}
                  searchPlaceholder="Search ticket number, subject, category, or employee..."
                  filters={[
                    {
                      id: 'ticket-status',
                      label: 'Status',
                      value: statusFilter,
                      onChange: setStatusFilter,
                      options: [
                        { value: 'All', label: 'All Statuses' },
                        { value: 'Open', label: 'Open' },
                        { value: 'InProgress', label: 'In Progress' },
                        { value: 'Resolved', label: 'Resolved' },
                        { value: 'Closed', label: 'Closed' },
                      ],
                    },
                  ]}
                />

                {!loadingTickets && filteredTickets.length === 0 ? (
                  <EmptyState
                    title="No helpdesk requests match"
                    description="Submit a new HR inquiry or clear your active filter."
                  />
                ) : (
                  <div className="d-flex flex-column gap-3">
                    {filteredTickets.map((t) => (
                      <HelpdeskTicketCard
                        key={t.id}
                        ticketNumber={t.ticketNumber}
                        title={t.title}
                        category={t.category}
                        priority={t.priority}
                        status={t.status}
                        requesterName={t.requesterName}
                        description={t.description}
                        resolutionNote={t.resolutionNote}
                        createdAtLabel={t.createdAtUtc.slice(0, 10)}
                        onUpdateStatus={
                          canManageHelpdesk
                            ? () => {
                                setTriageTarget(t);
                                setTriageForm({
                                  status: t.status,
                                  resolutionNote: t.resolutionNote ?? '',
                                });
                              }
                            : undefined
                        }
                      />
                    ))}
                  </div>
                )}
              </div>
            ),
          },
          {
            id: 'wiki',
            label: `HR Policy Wiki (${wikiArticles.length})`,
            content: (
              <div className="d-flex flex-column gap-3 pt-3">
                <FilterBar
                  searchValue={wikiSearch}
                  onSearchChange={setWikiSearch}
                  searchPlaceholder="Search policies, leave rules, payroll guides, stipends..."
                  filters={[
                    {
                      id: 'wiki-category',
                      label: 'Topic',
                      value: wikiCategory,
                      onChange: setWikiCategory,
                      options: [
                        { value: 'All', label: 'All Topics' },
                        { value: 'Leave & Time Off', label: 'Leave & Time Off' },
                        { value: 'Payroll & Tax', label: 'Payroll & Tax' },
                        { value: 'Travel & Expense', label: 'Travel & Expense' },
                        { value: 'Benefits & Insurance', label: 'Benefits & Insurance' },
                        { value: 'General HR', label: 'General HR' },
                      ],
                    },
                  ]}
                />
                {wikiArticles.length === 0 ? (
                  <EmptyState
                    title="No policy articles matched"
                    description="Try clearing filters or submit a ticket if you need HR guidance."
                  />
                ) : (
                  <div className="row g-3">
                    {wikiArticles.map((art) => (
                      <div key={art.id} className="col-12 md:col-6">
                        <SocialAndWikiCard
                          kind="WikiArticle"
                          title={art.title}
                          category={art.category}
                          authorOrMeta={`Author: ${art.authorName}`}
                          timestampLabel={art.createdAtUtc.slice(0, 10)}
                          body={`${art.summary} — ${art.contentBody}`}
                          helpfulCount={art.helpfulVotes}
                          onMarkHelpful={() => void voteWikiHelpful(art.id)}
                        />
                      </div>
                    ))}
                  </div>
                )}
              </div>
            ),
          },
          {
            id: 'announcements',
            label: `Announcements (${announcements.length})`,
            content: (
              <div className="d-flex flex-column gap-3 pt-3">
                {announcements.length === 0 ? (
                  <EmptyState
                    title="No company announcements"
                    description="HR announcements and policy updates will appear here."
                  />
                ) : (
                  announcements.map((item) => (
                    <Card
                      key={item.id}
                      header={
                        <div className="d-flex flex-wrap align-items-center justify-content-between gap-2">
                          <div>
                            <div className="fw-semibold">{item.title}</div>
                            <div className="small" style={{ color: 'var(--fg-3)' }}>
                              {item.category} · Published by {item.publishedByName} on{' '}
                              {item.publishedAtUtc.slice(0, 10)}
                            </div>
                          </div>
                          <div className="d-flex align-items-center gap-2">
                            {item.isPinned && (
                              <Badge variant="subtle" tone="primary" pill>
                                <span className="d-inline-flex align-items-center gap-1">
                                  <Pin size={12} strokeWidth={2} /> Pinned
                                </span>
                              </Badge>
                            )}
                            {canManageHelpdesk && (
                              <Button
                                size="sm"
                                variant="subtle"
                                tone="danger"
                                aria-label="Remove announcement"
                                onClick={() => void deleteAnnouncement(item.id)}
                              >
                                <Trash2 size={14} strokeWidth={1.75} />
                              </Button>
                            )}
                          </div>
                        </div>
                      }
                    >
                      <p className="mb-0 small" style={{ color: 'var(--fg-1)' }}>
                        {item.body}
                      </p>
                    </Card>
                  ))
                )}
              </div>
            ),
          },
        ]}
      />

      <Modal
        open={newTicketOpen}
        onClose={() => setNewTicketOpen(false)}
        size="md"
        headerTone="primary"
        title="Submit HR Helpdesk Request"
        footer={
          <>
            <Button size="sm" variant="subtle" tone="secondary" onClick={() => setNewTicketOpen(false)}>
              Cancel
            </Button>
            <Button size="sm" loading={creatingTicket} onClick={() => void handleSubmitTicket()}>
              Submit Request
            </Button>
          </>
        }
      >
        <div className="d-flex flex-column gap-3">
          <TextField
            controlSize="sm"
            label="Subject"
            placeholder="e.g. Employment verification letter"
            value={ticketForm.title}
            onChange={(e) => setTicketForm((p) => ({ ...p, title: e.target.value }))}
          />
          <div className="row g-2">
            <div className="col-12 sm:col-6">
              <SelectField
                controlSize="sm"
                label="Category"
                value={ticketForm.category}
                onChange={(e) => setTicketForm((p) => ({ ...p, category: e.target.value }))}
                options={[
                  { value: 'Payroll', label: 'Payroll' },
                  { value: 'Benefits', label: 'Benefits' },
                  { value: 'Employment Letter', label: 'Employment Letter' },
                  { value: 'Leave & Attendance', label: 'Leave & Attendance' },
                  { value: 'IT & Equipment', label: 'IT & Equipment' },
                  { value: 'General HR', label: 'General HR' },
                ]}
              />
            </div>
            <div className="col-12 sm:col-6">
              <SelectField
                controlSize="sm"
                label="Priority"
                value={ticketForm.priority}
                onChange={(e) => setTicketForm((p) => ({ ...p, priority: e.target.value }))}
                options={[
                  { value: 'Low', label: 'Low' },
                  { value: 'Normal', label: 'Normal' },
                  { value: 'High', label: 'High' },
                  { value: 'Urgent', label: 'Urgent' },
                ]}
              />
            </div>
          </div>
          <TextField
            controlSize="sm"
            label="Details"
            placeholder="Describe what you need help with..."
            value={ticketForm.description}
            onChange={(e) => setTicketForm((p) => ({ ...p, description: e.target.value }))}
          />
        </div>
      </Modal>

      <Modal
        open={Boolean(triageTarget)}
        onClose={() => setTriageTarget(null)}
        size="md"
        headerTone="primary"
        title={`Update Ticket · ${triageTarget?.ticketNumber ?? ''}`}
        subtitle={triageTarget?.title}
        footer={
          <>
            <Button size="sm" variant="subtle" tone="secondary" onClick={() => setTriageTarget(null)}>
              Cancel
            </Button>
            <Button size="sm" loading={updatingTicket} onClick={() => void handleUpdateTicket()}>
              Save Status
            </Button>
          </>
        }
      >
        <div className="d-flex flex-column gap-3">
          <SelectField
            controlSize="sm"
            label="Ticket Status"
            value={triageForm.status}
            onChange={(e) => setTriageForm((p) => ({ ...p, status: e.target.value }))}
            options={[
              { value: 'Open', label: 'Open' },
              { value: 'InProgress', label: 'In Progress' },
              { value: 'Resolved', label: 'Resolved' },
              { value: 'Closed', label: 'Closed' },
            ]}
          />
          <TextField
            controlSize="sm"
            label="HR Resolution Note"
            placeholder="Enter response sent to employee..."
            value={triageForm.resolutionNote}
            onChange={(e) => setTriageForm((p) => ({ ...p, resolutionNote: e.target.value }))}
          />
        </div>
      </Modal>

      <Modal
        open={announcementOpen}
        onClose={() => setAnnouncementOpen(false)}
        size="md"
        headerTone="primary"
        title="Publish Company Announcement"
        footer={
          <>
            <Button size="sm" variant="subtle" tone="secondary" onClick={() => setAnnouncementOpen(false)}>
              Cancel
            </Button>
            <Button
              size="sm"
              loading={publishingAnnouncement}
              onClick={() => void handlePublishAnnouncement()}
            >
              Publish
            </Button>
          </>
        }
      >
        <div className="d-flex flex-column gap-3">
          <TextField
            controlSize="sm"
            label="Headline"
            value={announcementForm.title}
            onChange={(e) => setAnnouncementForm((p) => ({ ...p, title: e.target.value }))}
          />
          <SelectField
            controlSize="sm"
            label="Category"
            value={announcementForm.category}
            onChange={(e) => setAnnouncementForm((p) => ({ ...p, category: e.target.value }))}
            options={[
              { value: 'Company News', label: 'Company News' },
              { value: 'Benefits', label: 'Benefits' },
              { value: 'Policy Update', label: 'Policy Update' },
              { value: 'Holiday', label: 'Holiday' },
              { value: 'Culture', label: 'Culture' },
            ]}
          />
          <TextField
            controlSize="sm"
            label="Announcement Message"
            value={announcementForm.body}
            onChange={(e) => setAnnouncementForm((p) => ({ ...p, body: e.target.value }))}
          />
          <Checkbox
            label="Pin to My Self-Service home screen"
            checked={announcementForm.isPinned}
            onChange={(e) => setAnnouncementForm((p) => ({ ...p, isPinned: e.target.checked }))}
          />
        </div>
      </Modal>

      <Modal
        open={wikiModalOpen}
        onClose={() => setWikiModalOpen(false)}
        size="md"
        headerTone="primary"
        title="Publish HR Policy Wiki Article"
        footer={
          <>
            <Button size="sm" variant="subtle" tone="secondary" onClick={() => setWikiModalOpen(false)}>
              Cancel
            </Button>
            <Button size="sm" tone="primary" loading={publishingWiki} onClick={() => void handlePublishWiki()}>
              Publish Article
            </Button>
          </>
        }
      >
        <div className="d-flex flex-column gap-3">
          <TextField
            controlSize="sm"
            label="Article Title"
            value={wikiForm.title}
            onChange={(e) => setWikiForm((p) => ({ ...p, title: e.target.value }))}
          />
          <SelectField
            controlSize="sm"
            label="Topic Category"
            value={wikiForm.category}
            onChange={(e) => setWikiForm((p) => ({ ...p, category: e.target.value }))}
            options={[
              { value: 'Leave & Time Off', label: 'Leave & Time Off' },
              { value: 'Payroll & Tax', label: 'Payroll & Tax' },
              { value: 'Travel & Expense', label: 'Travel & Expense' },
              { value: 'Benefits & Insurance', label: 'Benefits & Insurance' },
              { value: 'General HR', label: 'General HR' },
            ]}
          />
          <TextField
            controlSize="sm"
            label="Short Summary"
            value={wikiForm.summary}
            onChange={(e) => setWikiForm((p) => ({ ...p, summary: e.target.value }))}
          />
          <TextField
            controlSize="sm"
            label="Full Policy Guidance"
            value={wikiForm.contentBody}
            onChange={(e) => setWikiForm((p) => ({ ...p, contentBody: e.target.value }))}
          />
        </div>
      </Modal>
    </div>
  );
}
