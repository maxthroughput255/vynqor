import { useState } from 'react';
import { Award, MessageSquareHeart } from 'lucide-react';
import {
  Badge,
  Button,
  Card,
  EmptyState,
  Modal,
  SelectField,
  SocialAndWikiCard,
  StatCard,
  Tabs,
  TextField,
} from '@oceanslate/ui';
import {
  getApiErrorMessage,
  useCreatePulseSurveyMutation,
  useGetPeerKudosQuery,
  useGetPulseSurveysQuery,
  useGetSocialFeedQuery,
  useReactToSocialFeedMutation,
  useSendPeerKudoMutation,
  useSubmitPulseResponseMutation,
  type EmployeeDto,
  type PulseSurveySummaryDto,
} from '../../store/hrmsApi';
import { useAppDispatch } from '../../store/hooks';
import { showToast } from '../../store/uiSlice';

interface EngagementWorkspaceProps {
  employees: EmployeeDto[];
  currentEmployeeId?: string | null;
  canManageEngagement: boolean;
}

export function EngagementWorkspace({
  employees,
  currentEmployeeId,
  canManageEngagement,
}: EngagementWorkspaceProps) {
  const dispatch = useAppDispatch();
  const [surveyOpen, setSurveyOpen] = useState(false);
  const [surveyForm, setSurveyForm] = useState({ title: '', question: '' });

  const [respondTarget, setRespondTarget] = useState<PulseSurveySummaryDto | null>(null);
  const [respondForm, setRespondForm] = useState({ score: '5', comment: '' });

  const [kudoOpen, setKudoOpen] = useState(false);
  const [kudoForm, setKudoForm] = useState({
    toEmployeeId: employees.find((e) => e.id !== currentEmployeeId)?.id ?? employees[0]?.id ?? '',
    badgeCategory: 'Shipped Fast',
    message: '',
  });

  const { data: surveys = [] } = useGetPulseSurveysQuery();
  const { data: kudos = [] } = useGetPeerKudosQuery();
  const { data: socialFeed = [] } = useGetSocialFeedQuery();
  const [reactToSocialFeed] = useReactToSocialFeedMutation();
  const [createSurvey, { isLoading: creatingSurvey }] = useCreatePulseSurveyMutation();
  const [submitResponse, { isLoading: submittingResponse }] = useSubmitPulseResponseMutation();
  const [sendKudo, { isLoading: sendingKudo }] = useSendPeerKudoMutation();

  const avgSatisfaction =
    surveys.length > 0
      ? (surveys.reduce((acc, s) => acc + s.averageScore, 0) / surveys.length).toFixed(1)
      : '—';

  const latestEnps = surveys[0]?.enpsScore ?? 0;

  const handleCreateSurvey = async () => {
    try {
      await createSurvey(surveyForm).unwrap();
      setSurveyOpen(false);
      setSurveyForm({ title: '', question: '' });
      dispatch(
        showToast({
          title: 'Pulse Survey Launched',
          body: 'Team members can now submit feedback.',
          tone: 'success',
        })
      );
    } catch (err) {
      dispatch(
        showToast({
          title: 'Unable to Launch Survey',
          body: getApiErrorMessage(err, 'Survey title and question are required.'),
          tone: 'danger',
        })
      );
    }
  };

  const handleSubmitResponse = async () => {
    if (!respondTarget) return;
    try {
      await submitResponse({
        surveyId: respondTarget.id,
        score: Number(respondForm.score),
        comment: respondForm.comment || undefined,
      }).unwrap();
      setRespondTarget(null);
      setRespondForm({ score: '5', comment: '' });
      dispatch(
        showToast({
          title: 'Feedback Recorded',
          body: 'Thank you for sharing your pulse feedback.',
          tone: 'success',
        })
      );
    } catch (err) {
      dispatch(
        showToast({
          title: 'Unable to Submit Response',
          body: getApiErrorMessage(err),
          tone: 'danger',
        })
      );
    }
  };

  const handleSendKudo = async () => {
    const recipient =
      kudoForm.toEmployeeId || employees.find((e) => e.id !== currentEmployeeId)?.id;
    if (!recipient) return;
    try {
      await sendKudo({
        toEmployeeId: recipient,
        badgeCategory: kudoForm.badgeCategory,
        message: kudoForm.message,
      }).unwrap();
      setKudoOpen(false);
      setKudoForm((p) => ({ ...p, message: '' }));
      dispatch(
        showToast({
          title: 'Kudos Sent!',
          body: 'Your recognition has been posted to the team wall.',
          tone: 'success',
        })
      );
    } catch (err) {
      dispatch(
        showToast({
          title: 'Unable to Send Kudos',
          body: getApiErrorMessage(err),
          tone: 'danger',
        })
      );
    }
  };

  return (
    <div className="d-flex flex-column gap-4">
      <div className="row g-3">
        <div className="col-12 md:col-4">
          <StatCard label="Avg Pulse Rating" value={`${avgSatisfaction} / 5`} helperText="Workplace sentiment" tone="primary" />
        </div>
        <div className="col-12 md:col-4">
          <StatCard
            label="Latest Pulse eNPS"
            value={latestEnps >= 0 ? `+${latestEnps}` : String(latestEnps)}
            helperText="Net promoter score"
            tone={latestEnps >= 0 ? 'success' : 'warning'}
          />
        </div>
        <div className="col-12 md:col-4">
          <StatCard label="Peer Kudos Shared" value={kudos.length} helperText="Values recognition badges" tone="secondary" />
        </div>
      </div>

      <div className="d-flex flex-wrap justify-content-end gap-2">
        {canManageEngagement && (
          <Button size="sm" variant="outline" tone="secondary" onClick={() => setSurveyOpen(true)}>
            + Launch Pulse Survey
          </Button>
        )}
        {currentEmployeeId && (
          <Button size="sm" variant="solid" tone="primary" onClick={() => setKudoOpen(true)}>
            + Send Peer Kudos
          </Button>
        )}
      </div>

      <Tabs
        variant="underline"
        items={[
          {
            id: 'social-feed',
            label: `Social Feed & Celebrations (${socialFeed.length})`,
            content: (
              <div className="d-flex flex-column gap-3 pt-3">
                {socialFeed.length === 0 ? (
                  <EmptyState
                    title="No celebrations or feed updates"
                    description="Team milestones and company updates will appear here automatically."
                  />
                ) : (
                  <div className="row g-3">
                    {socialFeed.map((post) => (
                      <div key={post.targetKey} className="col-12 md:col-6">
                        <SocialAndWikiCard
                          kind="SocialPost"
                          title={post.title}
                          category={post.category}
                          authorOrMeta={post.authorOrMeta}
                          timestampLabel={post.timestampLabel}
                          body={post.body}
                          celebrateCount={post.celebrateCount}
                          likeCount={post.likeCount}
                          onCelebrate={
                            currentEmployeeId
                              ? () => {
                                  void reactToSocialFeed({
                                    targetType: post.targetType,
                                    targetKey: post.targetKey,
                                    reactionType: 'Celebrate',
                                  }).unwrap();
                                }
                              : undefined
                          }
                          onLike={
                            currentEmployeeId
                              ? () => {
                                  void reactToSocialFeed({
                                    targetType: post.targetType,
                                    targetKey: post.targetKey,
                                    reactionType: 'Like',
                                  }).unwrap();
                                }
                              : undefined
                          }
                        />
                      </div>
                    ))}
                  </div>
                )}
              </div>
            ),
          },
          {
            id: 'kudos',
            label: `Peer Kudos Wall (${kudos.length})`,
            content: (
              <div className="d-flex flex-column gap-3 pt-3">
                {kudos.length === 0 ? (
                  <EmptyState
                    title="No recognition badges shared yet"
                    description="Celebrate teammates by sending the first kudos badge."
                  />
                ) : (
                  <div className="row g-3">
                    {kudos.map((k) => (
                      <div key={k.id} className="col-12 md:col-6">
                        <Card className="h-100">
                          <div className="d-flex align-items-start justify-content-between gap-2 mb-2">
                            <div className="d-flex align-items-center gap-2">
                              <span
                                className="d-inline-flex align-items-center justify-content-center rounded-2"
                                style={{
                                  width: '2rem',
                                  height: '2rem',
                                  backgroundColor: 'var(--bg-2)',
                                  color: 'var(--ds-primary, #0F4C75)',
                                }}
                              >
                                <Award size={16} strokeWidth={1.75} />
                              </span>
                              <div className="lh-sm">
                                <div className="fw-semibold">
                                  {k.fromEmployeeName} → {k.toEmployeeName}
                                </div>
                                <div className="small" style={{ color: 'var(--fg-3)' }}>
                                  {k.toDepartmentName} · {k.createdAtUtc.slice(0, 10)}
                                </div>
                              </div>
                            </div>
                            <Badge variant="subtle" tone="primary" pill>
                              {k.badgeCategory}
                            </Badge>
                          </div>
                          <p className="mb-0 small" style={{ color: 'var(--fg-1)' }}>
                            “{k.message}”
                          </p>
                        </Card>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            ),
          },
          {
            id: 'surveys',
            label: `Pulse Surveys (${surveys.length})`,
            content: (
              <div className="d-flex flex-column gap-3 pt-3">
                {surveys.length === 0 ? (
                  <EmptyState
                    title="No active pulse surveys"
                    description="HR leaders can launch periodic engagement check-ins here."
                  />
                ) : (
                  surveys.map((s) => (
                    <Card key={s.id}>
                      <div className="d-flex flex-wrap align-items-start justify-content-between gap-3">
                        <div className="min-w-0 flex-grow-1">
                          <div className="d-flex align-items-center gap-2">
                            <MessageSquareHeart size={17} strokeWidth={1.75} style={{ color: 'var(--ds-primary, #0F4C75)' }} />
                            <span className="fw-semibold">{s.title}</span>
                            <Badge variant="subtle" tone={s.isActive ? 'success' : 'secondary'} pill>
                              {s.isActive ? 'Open' : 'Closed'}
                            </Badge>
                          </div>
                          <p className="small mt-1 mb-2" style={{ color: 'var(--fg-2)' }}>
                            {s.question}
                          </p>
                          <div className="d-flex flex-wrap gap-3 small" style={{ color: 'var(--fg-3)' }}>
                            <span>Responses: <strong>{s.responseCount}</strong></span>
                            <span>Avg Score: <strong>{s.averageScore.toFixed(1)} / 5</strong></span>
                            <span>eNPS: <strong>{s.enpsScore >= 0 ? `+${s.enpsScore}` : s.enpsScore}</strong></span>
                            {s.myScore && <Badge variant="subtle" tone="info" pill>Your rating: {s.myScore}/5</Badge>}
                          </div>
                        </div>
                        {currentEmployeeId && s.isActive && (
                          <Button
                            size="sm"
                            variant={s.myScore ? 'outline' : 'solid'}
                            tone="primary"
                            onClick={() => {
                              setRespondTarget(s);
                              setRespondForm({ score: String(s.myScore ?? 5), comment: '' });
                            }}
                          >
                            {s.myScore ? 'Update Vote' : 'Share Rating'}
                          </Button>
                        )}
                      </div>
                    </Card>
                  ))
                )}
              </div>
            ),
          },
        ]}
      />

      <Modal
        open={surveyOpen}
        onClose={() => setSurveyOpen(false)}
        size="md"
        headerTone="primary"
        title="Launch Pulse Survey"
        footer={
          <>
            <Button size="sm" variant="subtle" tone="secondary" onClick={() => setSurveyOpen(false)}>
              Cancel
            </Button>
            <Button size="sm" loading={creatingSurvey} onClick={() => void handleCreateSurvey()}>
              Launch Survey
            </Button>
          </>
        }
      >
        <div className="d-flex flex-column gap-3">
          <TextField
            controlSize="sm"
            label="Survey Title"
            value={surveyForm.title}
            onChange={(e) => setSurveyForm((p) => ({ ...p, title: e.target.value }))}
          />
          <TextField
            controlSize="sm"
            label="Question"
            value={surveyForm.question}
            onChange={(e) => setSurveyForm((p) => ({ ...p, question: e.target.value }))}
          />
        </div>
      </Modal>

      <Modal
        open={Boolean(respondTarget)}
        onClose={() => setRespondTarget(null)}
        size="sm"
        headerTone="primary"
        title={respondTarget?.title ?? 'Share Pulse Rating'}
        footer={
          <>
            <Button size="sm" variant="subtle" tone="secondary" onClick={() => setRespondTarget(null)}>
              Cancel
            </Button>
            <Button size="sm" loading={submittingResponse} onClick={() => void handleSubmitResponse()}>
              Submit Rating
            </Button>
          </>
        }
      >
        <div className="d-flex flex-column gap-3">
          <SelectField
            controlSize="sm"
            label="Rating (1–5)"
            value={respondForm.score}
            onChange={(e) => setRespondForm((p) => ({ ...p, score: e.target.value }))}
            options={[
              { value: '5', label: '5 — Thriving / Very Satisfied' },
              { value: '4', label: '4 — Good / Supported' },
              { value: '3', label: '3 — Neutral' },
              { value: '2', label: '2 — Needs Attention' },
              { value: '1', label: '1 — Blocked / Frustrated' },
            ]}
          />
          <TextField
            controlSize="sm"
            label="Optional Feedback Comment"
            value={respondForm.comment}
            onChange={(e) => setRespondForm((p) => ({ ...p, comment: e.target.value }))}
          />
        </div>
      </Modal>

      <Modal
        open={kudoOpen}
        onClose={() => setKudoOpen(false)}
        size="md"
        headerTone="primary"
        title="Send Peer Recognition Kudos"
        footer={
          <>
            <Button size="sm" variant="subtle" tone="secondary" onClick={() => setKudoOpen(false)}>
              Cancel
            </Button>
            <Button size="sm" loading={sendingKudo} onClick={() => void handleSendKudo()}>
              Send Kudos
            </Button>
          </>
        }
      >
        <div className="d-flex flex-column gap-3">
          <SelectField
            controlSize="sm"
            label="Recognize Teammate"
            value={kudoForm.toEmployeeId}
            onChange={(e) => setKudoForm((p) => ({ ...p, toEmployeeId: e.target.value }))}
            options={employees
              .filter((e) => e.id !== currentEmployeeId)
              .map((e) => ({ value: e.id, label: `${e.fullName} (${e.departmentName})` }))}
          />
          <SelectField
            controlSize="sm"
            label="Value Badge"
            value={kudoForm.badgeCategory}
            onChange={(e) => setKudoForm((p) => ({ ...p, badgeCategory: e.target.value }))}
            options={[
              { value: 'Shipped Fast', label: 'Shipped Fast' },
              { value: 'Team Player', label: 'Team Player' },
              { value: 'Mentor', label: 'Mentor' },
              { value: 'Craftsmanship', label: 'Craftsmanship' },
              { value: 'Ownership', label: 'Ownership' },
            ]}
          />
          <TextField
            controlSize="sm"
            label="Appreciation Note"
            placeholder="Share what they did that helped the team..."
            value={kudoForm.message}
            onChange={(e) => setKudoForm((p) => ({ ...p, message: e.target.value }))}
          />
        </div>
      </Modal>
    </div>
  );
}
