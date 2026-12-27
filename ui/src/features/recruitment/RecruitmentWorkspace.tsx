import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Badge,
  Button,
  CandidateEvaluationCard,
  Card,
  FileDropzone,
  ListView,
  Modal,
  PipelineBoard,
  SelectField,
  Spinner,
  StatCard,
  Tabs,
  TextField,
  type PipelineCandidateCard,
} from '@oceanslate/ui';
import {
  getApiErrorMessage,
  useConvertCandidateToEmployeeMutation,
  useCreateCandidateMutation,
  useCreateInterviewScorecardMutation,
  useCreateJobRequisitionMutation,
  useFetchCandidateResumeMutation,
  useGetCandidateBgvChecksQuery,
  useGetCandidateOffersQuery,
  useGetInterviewScorecardsQuery,
  useInitiateCandidateBgvMutation,
  useMoveCandidateStageMutation,
  useRespondToCandidateOfferMutation,
  useUpdateBgvCheckMutation,
  useUpdateRequisitionStatusMutation,
  useUpsertCandidateOfferMutation,
  type CandidateDto,
  type DepartmentDto,
  type EmployeeDto,
  type JobRequisitionDto,
} from '../../store/hrmsApi';
import { useAppDispatch } from '../../store/hooks';
import { showToast } from '../../store/uiSlice';
import { isoDateOffset } from '../../utils/hrmsHelpers';

interface RecruitmentWorkspaceProps {
  jobRequisitions: JobRequisitionDto[];
  candidates: CandidateDto[];
  loadingCandidates: boolean;
  departments: DepartmentDto[];
  employees: EmployeeDto[];
  onPrintOfferLetter: (candidateId: string) => void;
  newReqTrigger?: number;
  addCandidateTrigger?: number;
}

export function RecruitmentWorkspace({
  jobRequisitions,
  candidates,
  loadingCandidates,
  departments,
  employees,
  onPrintOfferLetter,
  newReqTrigger = 0,
  addCandidateTrigger = 0,
}: RecruitmentWorkspaceProps) {
  const dispatch = useAppDispatch();
  const [reqFilterId, setReqFilterId] = useState('All');
  const [reqModalOpen, setReqModalOpen] = useState(false);
  const [reqForm, setReqForm] = useState({
    title: '',
    departmentId: '',
    location: 'Remote',
    employmentType: 'Full-Time',
    openings: '1',
    targetSalaryMin: '110000',
    targetSalaryMax: '145000',
    description: '',
  });
  const [candModalOpen, setCandModalOpen] = useState(false);
  const [candForm, setCandForm] = useState({
    jobRequisitionId: '',
    firstName: '',
    middleName: '',
    lastName: '',
    email: '',
    phone: '',
    rating: '4',
    notes: '',
  });
  const [candResumeFile, setCandResumeFile] = useState<File | null>(null);
  const [convertTarget, setConvertTarget] = useState<CandidateDto | null>(null);
  const [convertForm, setConvertForm] = useState({
    baseSalary: '130000',
    hireDate: isoDateOffset(7),
    managerId: '',
  });

  const [createJobRequisition, { isLoading: creatingReq }] = useCreateJobRequisitionMutation();
  const [updateRequisitionStatus] = useUpdateRequisitionStatusMutation();
  const [createCandidate, { isLoading: creatingCandidate }] = useCreateCandidateMutation();
  const [moveCandidateStage] = useMoveCandidateStageMutation();
  const [convertCandidateToEmployee, { isLoading: convertingCandidate }] =
    useConvertCandidateToEmployeeMutation();
  const [fetchCandidateResume] = useFetchCandidateResumeMutation();
  const { data: scorecards = [] } = useGetInterviewScorecardsQuery();
  const { data: candidateOffers = [] } = useGetCandidateOffersQuery();
  const { data: bgvChecks = [] } = useGetCandidateBgvChecksQuery();
  const [createScorecard, { isLoading: savingScorecard }] = useCreateInterviewScorecardMutation();
  const [upsertOffer, { isLoading: savingOffer }] = useUpsertCandidateOfferMutation();
  const [respondOffer] = useRespondToCandidateOfferMutation();
  const [initiateBgv] = useInitiateCandidateBgvMutation();
  const [updateBgvCheck] = useUpdateBgvCheckMutation();

  const [scorecardModalOpen, setScorecardModalOpen] = useState(false);
  const [scorecardForm, setScorecardForm] = useState({
    candidateId: '',
    roundName: 'Technical Deep Dive',
    interviewerName: '',
    technicalScore: '5',
    communicationScore: '4',
    problemSolvingScore: '5',
    recommendation: 'Hire',
    notes: '',
  });
  const [offerModalOpen, setOfferModalOpen] = useState(false);
  const [offerForm, setOfferForm] = useState({
    candidateId: '',
    baseSalary: '135000',
    variablePay: '15000',
    signingBonus: '10000',
    proposedJoiningDate: isoDateOffset(21),
    preBoardingProgressPercent: '40',
    preBoardingNotes: 'Welcome kit and hardware provisioning queued.',
  });

  const openScorecardFor = (cand?: CandidateDto) => {
    setScorecardForm({
      candidateId: cand?.id ?? candidates[0]?.id ?? '',
      roundName: 'Technical Deep Dive',
      interviewerName: employees[0]?.fullName ?? '',
      technicalScore: '5',
      communicationScore: '4',
      problemSolvingScore: '5',
      recommendation: 'Hire',
      notes: '',
    });
    setScorecardModalOpen(true);
  };

  const openOfferFor = (cand?: CandidateDto) => {
    const target = cand ?? candidates[0];
    const existing = target ? candidateOffers.find((o) => o.candidateId === target.id) : undefined;
    const req = target ? jobRequisitions.find((r) => r.id === target.jobRequisitionId) : undefined;
    setOfferForm({
      candidateId: target?.id ?? '',
      baseSalary: String(existing?.baseSalary ?? req?.targetSalaryMin ?? 135000),
      variablePay: String(existing?.variablePay ?? 15000),
      signingBonus: String(existing?.signingBonus ?? 10000),
      proposedJoiningDate: existing?.proposedJoiningDate ?? isoDateOffset(21),
      preBoardingProgressPercent: String(existing?.preBoardingProgressPercent ?? 40),
      preBoardingNotes: existing?.preBoardingNotes || 'Welcome kit and hardware provisioning queued.',
    });
    setOfferModalOpen(true);
  };

  const handleSaveScorecard = async () => {
    if (!scorecardForm.candidateId || !scorecardForm.interviewerName.trim()) return;
    try {
      await createScorecard({
        candidateId: scorecardForm.candidateId,
        roundName: scorecardForm.roundName,
        interviewerName: scorecardForm.interviewerName.trim(),
        technicalScore: Number(scorecardForm.technicalScore),
        communicationScore: Number(scorecardForm.communicationScore),
        problemSolvingScore: Number(scorecardForm.problemSolvingScore),
        recommendation: scorecardForm.recommendation,
        notes: scorecardForm.notes || undefined,
      }).unwrap();
      setScorecardModalOpen(false);
      dispatch(showToast({ title: 'Scorecard Saved', body: 'Interview evaluation recorded.', tone: 'success' }));
    } catch (err) {
      dispatch(showToast({ title: 'Save Failed', body: getApiErrorMessage(err), tone: 'danger' }));
    }
  };

  const handleSaveOffer = async () => {
    if (!offerForm.candidateId) return;
    try {
      await upsertOffer({
        candidateId: offerForm.candidateId,
        baseSalary: Number(offerForm.baseSalary) || 120000,
        variablePay: Number(offerForm.variablePay) || 0,
        signingBonus: Number(offerForm.signingBonus) || 0,
        proposedJoiningDate: offerForm.proposedJoiningDate,
        sendImmediately: true,
        preBoardingProgressPercent: Number(offerForm.preBoardingProgressPercent) || 0,
        preBoardingNotes: offerForm.preBoardingNotes,
      }).unwrap();
      setOfferModalOpen(false);
      dispatch(showToast({ title: 'Offer Dispatched', body: 'CTC breakup package sent to candidate.', tone: 'success' }));
    } catch (err) {
      dispatch(showToast({ title: 'Offer Failed', body: getApiErrorMessage(err), tone: 'danger' }));
    }
  };

  const lastReqTriggerRef = useRef(newReqTrigger);
  useEffect(() => {
    if (newReqTrigger > 0 && newReqTrigger !== lastReqTriggerRef.current) {
      lastReqTriggerRef.current = newReqTrigger;
      setReqForm((p) => ({
        ...p,
        departmentId: departments[0]?.id ?? '',
        title: '',
        description: '',
      }));
      setReqModalOpen(true);
    }
  }, [newReqTrigger, departments]);

  const lastCandTriggerRef = useRef(addCandidateTrigger);
  useEffect(() => {
    if (addCandidateTrigger > 0 && addCandidateTrigger !== lastCandTriggerRef.current) {
      lastCandTriggerRef.current = addCandidateTrigger;
      setCandForm({
        jobRequisitionId: jobRequisitions[0]?.id ?? '',
        firstName: '',
        middleName: '',
        lastName: '',
        email: '',
        phone: '',
        rating: '4',
        notes: '',
      });
      setCandResumeFile(null);
      setCandModalOpen(true);
    }
  }, [addCandidateTrigger, jobRequisitions]);

  const filteredCandidates = useMemo(
    () =>
      reqFilterId === 'All'
        ? candidates
        : candidates.filter((c) => c.jobRequisitionId === reqFilterId),
    [candidates, reqFilterId]
  );

  const handleCreateRequisition = async () => {
    try {
      await createJobRequisition({
        title: reqForm.title.trim(),
        departmentId: reqForm.departmentId || departments[0]?.id || '',
        location: reqForm.location.trim(),
        employmentType: reqForm.employmentType,
        openings: Number(reqForm.openings) || 1,
        targetSalaryMin: Number(reqForm.targetSalaryMin) || 80000,
        targetSalaryMax: Number(reqForm.targetSalaryMax) || 120000,
        description: reqForm.description.trim() || undefined,
      }).unwrap();
      setReqModalOpen(false);
      dispatch(
        showToast({
          title: 'Requisition Opened',
          body: `${reqForm.title} added to Talent Acquisition.`,
          tone: 'success',
        })
      );
    } catch (err) {
      dispatch(showToast({ title: 'Save Failed', body: getApiErrorMessage(err), tone: 'danger' }));
    }
  };

  const handleCreateCandidate = async () => {
    try {
      await createCandidate({
        jobRequisitionId: candForm.jobRequisitionId || jobRequisitions[0]?.id || '',
        firstName: candForm.firstName.trim(),
        middleName: candForm.middleName.trim() || undefined,
        lastName: candForm.lastName.trim(),
        email: candForm.email.trim(),
        phone: candForm.phone.trim() || undefined,
        rating: Number(candForm.rating) || 4,
        notes: candForm.notes.trim() || undefined,
        resume: candResumeFile,
      }).unwrap();
      setCandModalOpen(false);
      setCandResumeFile(null);
      dispatch(
        showToast({
          title: 'Candidate Added',
          body: 'Candidate added to recruiting pipeline.',
          tone: 'success',
        })
      );
    } catch (err) {
      dispatch(showToast({ title: 'Add Failed', body: getApiErrorMessage(err), tone: 'danger' }));
    }
  };

  const handleConvertCandidate = async () => {
    if (!convertTarget) return;
    try {
      await convertCandidateToEmployee({
        id: convertTarget.id,
        baseSalary: Number(convertForm.baseSalary) || 120000,
        hireDate: convertForm.hireDate,
        managerId: convertForm.managerId || undefined,
      }).unwrap();
      setConvertTarget(null);
      dispatch(
        showToast({
          title: 'Hire Onboarded',
          body: `${convertTarget.fullName} converted to an active employee.`,
          tone: 'success',
        })
      );
    } catch (err) {
      dispatch(
        showToast({ title: 'Conversion Failed', body: getApiErrorMessage(err), tone: 'danger' })
      );
    }
  };

  const handleDownloadCandidateResume = async (cand: PipelineCandidateCard) => {
    try {
      const res = await fetchCandidateResume({
        id: cand.id,
        fileName: cand.resumeFileName ?? 'resume.pdf',
        contentType: 'application/pdf',
      }).unwrap();
      const link = document.createElement('a');
      link.href = res.blobUrl;
      link.download = res.fileName;
      document.body.appendChild(link);
      link.click();
      link.remove();
      setTimeout(() => URL.revokeObjectURL(res.blobUrl), 1500);
    } catch (err) {
      dispatch(showToast({ title: 'Download Failed', body: getApiErrorMessage(err), tone: 'danger' }));
    }
  };

  return (
    <div className="d-flex flex-column gap-4">
      <div className="row g-3">
        <div className="col-12 sm:col-6 xl:col-3">
          <StatCard
            label="Open Requisitions"
            value={jobRequisitions.filter((r) => r.status === 'Open').length}
            tone="primary"
          />
        </div>
        <div className="col-12 sm:col-6 xl:col-3">
          <StatCard label="Active Candidates" value={candidates.length} tone="info" />
        </div>
        <div className="col-12 sm:col-6 xl:col-3">
          <StatCard
            label="Interview & Offer"
            value={candidates.filter((c) => c.stage === 'Interview' || c.stage === 'Offer').length}
            tone="secondary"
          />
        </div>
        <div className="col-12 sm:col-6 xl:col-3">
          <StatCard
            label="Hired Candidates"
            value={candidates.filter((c) => c.stage === 'Hired').length}
            tone="success"
          />
        </div>
      </div>

      <Card>
        <Tabs
          variant="underline"
          items={[
            {
              id: 'pipeline',
              label: `Candidate Pipeline (${filteredCandidates.length})`,
              content: (
                <div className="d-flex flex-column gap-3 pt-3">
                  <div className="row g-2 align-items-end">
                    <div className="col-12 md:col-4">
                      <SelectField
                        controlSize="sm"
                        label="Filter by Requisition"
                        value={reqFilterId}
                        onChange={(e) => setReqFilterId(e.target.value)}
                        options={[
                          { value: 'All', label: 'All Open Positions' },
                          ...jobRequisitions.map((r) => ({
                            value: r.id,
                            label: `${r.title} (${r.departmentName})`,
                          })),
                        ]}
                      />
                    </div>
                  </div>

                  {loadingCandidates ? (
                    <div className="d-flex justify-content-center py-5">
                      <Spinner tone="primary" />
                    </div>
                  ) : (
                    <PipelineBoard
                      candidates={filteredCandidates}
                      onMoveStage={(id, stage) => void moveCandidateStage({ id, stage })}
                      onDownloadResume={(cand) => void handleDownloadCandidateResume(cand)}
                      onGenerateOffer={(cand) => onPrintOfferLetter(cand.id)}
                      onConvertToEmployee={(cand) => {
                        const full = candidates.find((x) => x.id === cand.id) ?? null;
                        if (!full) return;
                        const req = jobRequisitions.find((r) => r.id === full.jobRequisitionId);
                        setConvertForm({
                          baseSalary: String(req?.targetSalaryMin ?? 130000),
                          hireDate: isoDateOffset(7),
                          managerId: employees[0]?.id ?? '',
                        });
                        setConvertTarget(full);
                      }}
                    />
                  )}
                </div>
              ),
            },
            {
              id: 'evaluations',
              label: `Scorecards, Offers & BGV (${candidates.length})`,
              content: (
                <div className="d-flex flex-column gap-3 pt-3">
                  <div className="d-flex flex-wrap align-items-center justify-content-between gap-2">
                    <div className="small" style={{ color: 'var(--fg-2)' }}>
                      Track panel ratings, CTC compensation offers, candidate e-acceptance, pre-boarding, and background verification.
                    </div>
                    <div className="d-flex flex-wrap gap-2">
                      <Button size="sm" variant="outline" tone="primary" onClick={() => openScorecardFor()}>
                        + Log Scorecard
                      </Button>
                      <Button size="sm" tone="primary" onClick={() => openOfferFor()}>
                        + Create CTC Offer
                      </Button>
                    </div>
                  </div>
                  <div className="row g-3">
                    {filteredCandidates.map((cand) => {
                      const candCards = scorecards.filter((s) => s.candidateId === cand.id);
                      const candOffer = candidateOffers.find((o) => o.candidateId === cand.id) ?? null;
                      const candBgv = bgvChecks.filter((b) => b.candidateId === cand.id);
                      return (
                        <div key={cand.id} className="col-12 lg:col-6">
                          <CandidateEvaluationCard
                            candidateName={cand.fullName}
                            roleTitle={cand.requisitionTitle}
                            departmentName={cand.departmentName}
                            stage={cand.stage}
                            scorecards={candCards}
                            offer={candOffer}
                            bgvChecks={candBgv}
                            onAddScorecard={() => openScorecardFor(cand)}
                            onIssueOffer={() => openOfferFor(cand)}
                            onAcceptOffer={(offerId) => {
                              void respondOffer({
                                id: offerId,
                                accept: true,
                                signatureName: cand.fullName,
                                comments: 'E-signed candidate offer acceptance',
                              })
                                .unwrap()
                                .then(() =>
                                  dispatch(
                                    showToast({
                                      title: 'Offer Accepted',
                                      body: `${cand.fullName} e-signed the offer and moved to Hired.`,
                                      tone: 'success',
                                    })
                                  )
                                )
                                .catch((err) =>
                                  dispatch(showToast({ title: 'Update Failed', body: getApiErrorMessage(err), tone: 'danger' }))
                                );
                            }}
                            onDeclineOffer={(offerId) => {
                              void respondOffer({
                                id: offerId,
                                accept: false,
                                comments: 'Candidate declined offer',
                              }).unwrap();
                            }}
                            onInitiateBgv={() => {
                              void initiateBgv({ candidateId: cand.id })
                                .unwrap()
                                .then(() =>
                                  dispatch(
                                    showToast({
                                      title: 'BGV Initiated',
                                      body: `4 verification checks queued for ${cand.fullName}.`,
                                      tone: 'primary',
                                    })
                                  )
                                )
                                .catch((err) =>
                                  dispatch(showToast({ title: 'BGV Failed', body: getApiErrorMessage(err), tone: 'danger' }))
                                );
                            }}
                            onClearBgvCheck={(checkId) => {
                              void updateBgvCheck({ id: checkId, status: 'Cleared', remarks: 'Verified clean' }).unwrap();
                            }}
                            onFlagBgvCheck={(checkId) => {
                              void updateBgvCheck({ id: checkId, status: 'Flagged', remarks: 'Needs manual HR review' }).unwrap();
                            }}
                          />
                        </div>
                      );
                    })}
                  </div>
                </div>
              ),
            },
            {
              id: 'requisitions',
              label: `Job Requisitions (${jobRequisitions.length})`,
              content: (
                <div className="pt-3">
                  <ListView
                    items={jobRequisitions.map((req) => ({
                      id: req.id,
                      title: (
                        <span className="d-inline-flex align-items-center gap-2 flex-wrap">
                          <span>{req.title}</span>
                          <Badge
                            variant="subtle"
                            tone={
                              req.status === 'Open'
                                ? 'success'
                                : req.status === 'Paused'
                                  ? 'info'
                                  : 'secondary'
                            }
                            pill
                            dot
                          >
                            {req.status}
                          </Badge>
                        </span>
                      ),
                      subtitle: `${req.departmentName} · ${req.location} · ${req.employmentType} · $${req.targetSalaryMin.toLocaleString()}–$${req.targetSalaryMax.toLocaleString()}`,
                      trailing: (
                        <div className="d-flex align-items-center gap-2">
                          <Badge variant="subtle" tone="primary" pill>
                            {req.candidateCount} applicants · {req.openings} seat(s)
                          </Badge>
                          <Button
                            size="xs"
                            variant="outline"
                            tone="secondary"
                            onClick={() =>
                              void updateRequisitionStatus({
                                id: req.id,
                                status: req.status === 'Open' ? 'Paused' : 'Open',
                              })
                            }
                          >
                            {req.status === 'Open' ? 'Pause' : 'Reopen'}
                          </Button>
                        </div>
                      ),
                    }))}
                  />
                </div>
              ),
            },
          ]}
        />
      </Card>

      <Modal
        open={reqModalOpen}
        onClose={() => setReqModalOpen(false)}
        size="lg"
        headerTone="primary"
        title="Open Job Requisition"
        footer={
          <>
            <Button size="sm" variant="subtle" tone="secondary" onClick={() => setReqModalOpen(false)}>
              Cancel
            </Button>
            <Button
              size="sm"
              loading={creatingReq}
              disabled={!reqForm.title.trim()}
              onClick={() => void handleCreateRequisition()}
            >
              Create Requisition
            </Button>
          </>
        }
      >
        <div className="row g-3">
          <div className="col-12 md:col-6">
            <TextField
              controlSize="sm"
              label="Role Title"
              placeholder="e.g. Staff Backend Engineer"
              value={reqForm.title}
              onChange={(e) => setReqForm((p) => ({ ...p, title: e.target.value }))}
            />
          </div>
          <div className="col-12 md:col-6">
            <SelectField
              controlSize="sm"
              label="Department"
              value={reqForm.departmentId}
              onChange={(e) => setReqForm((p) => ({ ...p, departmentId: e.target.value }))}
              options={departments.map((d) => ({ value: d.id, label: `${d.name} (${d.code})` }))}
            />
          </div>
          <div className="col-12 md:col-4">
            <TextField
              controlSize="sm"
              label="Location"
              value={reqForm.location}
              onChange={(e) => setReqForm((p) => ({ ...p, location: e.target.value }))}
            />
          </div>
          <div className="col-12 md:col-4">
            <SelectField
              controlSize="sm"
              label="Employment Type"
              value={reqForm.employmentType}
              onChange={(e) => setReqForm((p) => ({ ...p, employmentType: e.target.value }))}
              options={[
                { value: 'Full-Time', label: 'Full-Time' },
                { value: 'Contract', label: 'Contract' },
                { value: 'Part-Time', label: 'Part-Time' },
              ]}
            />
          </div>
          <div className="col-12 md:col-4">
            <TextField
              controlSize="sm"
              label="Openings"
              type="number"
              min="1"
              value={reqForm.openings}
              onChange={(e) => setReqForm((p) => ({ ...p, openings: e.target.value }))}
            />
          </div>
          <div className="col-12 md:col-6">
            <TextField
              controlSize="sm"
              label="Target Min Salary (USD)"
              type="number"
              value={reqForm.targetSalaryMin}
              onChange={(e) => setReqForm((p) => ({ ...p, targetSalaryMin: e.target.value }))}
            />
          </div>
          <div className="col-12 md:col-6">
            <TextField
              controlSize="sm"
              label="Target Max Salary (USD)"
              type="number"
              value={reqForm.targetSalaryMax}
              onChange={(e) => setReqForm((p) => ({ ...p, targetSalaryMax: e.target.value }))}
            />
          </div>
          <div className="col-12">
            <TextField
              controlSize="sm"
              label="Description (Optional)"
              value={reqForm.description}
              onChange={(e) => setReqForm((p) => ({ ...p, description: e.target.value }))}
            />
          </div>
        </div>
      </Modal>

      <Modal
        open={candModalOpen}
        onClose={() => setCandModalOpen(false)}
        size="lg"
        scrollable
        headerTone="primary"
        title="Add Candidate Application"
        footer={
          <>
            <Button size="sm" variant="subtle" tone="secondary" onClick={() => setCandModalOpen(false)}>
              Cancel
            </Button>
            <Button
              size="sm"
              loading={creatingCandidate}
              disabled={!candForm.firstName.trim() || !candForm.lastName.trim() || !candForm.email.trim()}
              onClick={() => void handleCreateCandidate()}
            >
              Add Candidate
            </Button>
          </>
        }
      >
        <div className="d-flex flex-column gap-3">
          <div className="row g-3">
            <div className="col-12">
              <SelectField
                controlSize="sm"
                label="Job Requisition"
                value={candForm.jobRequisitionId}
                onChange={(e) => setCandForm((p) => ({ ...p, jobRequisitionId: e.target.value }))}
                options={jobRequisitions.map((r) => ({
                  value: r.id,
                  label: `${r.title} (${r.departmentName})`,
                }))}
              />
            </div>
            <div className="col-12 md:col-4">
              <TextField
                controlSize="sm"
                label="First Name"
                value={candForm.firstName}
                onChange={(e) => setCandForm((p) => ({ ...p, firstName: e.target.value }))}
              />
            </div>
            <div className="col-12 md:col-4">
              <TextField
                controlSize="sm"
                label="Middle Name (Optional)"
                value={candForm.middleName}
                onChange={(e) => setCandForm((p) => ({ ...p, middleName: e.target.value }))}
              />
            </div>
            <div className="col-12 md:col-4">
              <TextField
                controlSize="sm"
                label="Last Name"
                value={candForm.lastName}
                onChange={(e) => setCandForm((p) => ({ ...p, lastName: e.target.value }))}
              />
            </div>
            <div className="col-12 md:col-6">
              <TextField
                controlSize="sm"
                label="Email"
                type="email"
                value={candForm.email}
                onChange={(e) => setCandForm((p) => ({ ...p, email: e.target.value }))}
              />
            </div>
            <div className="col-12 md:col-3">
              <TextField
                controlSize="sm"
                label="Phone (Optional)"
                value={candForm.phone}
                onChange={(e) => setCandForm((p) => ({ ...p, phone: e.target.value }))}
              />
            </div>
            <div className="col-12 md:col-3">
              <SelectField
                controlSize="sm"
                label="Rating"
                value={candForm.rating}
                onChange={(e) => setCandForm((p) => ({ ...p, rating: e.target.value }))}
                options={[
                  { value: '5', label: '5 / 5' },
                  { value: '4', label: '4 / 5' },
                  { value: '3', label: '3 / 5' },
                  { value: '2', label: '2 / 5' },
                ]}
              />
            </div>
            <div className="col-12">
              <TextField
                controlSize="sm"
                label="Interview Notes"
                value={candForm.notes}
                onChange={(e) => setCandForm((p) => ({ ...p, notes: e.target.value }))}
              />
            </div>
          </div>

          <FileDropzone
            compact
            label="Resume Attachment (Optional)"
            accept=".pdf,.doc,.docx,.txt"
            file={candResumeFile}
            onFileChange={setCandResumeFile}
          />
        </div>
      </Modal>

      <Modal
        open={Boolean(convertTarget)}
        onClose={() => setConvertTarget(null)}
        size="md"
        headerTone="success"
        title="Convert Hired Candidate to Employee"
        subtitle={convertTarget ? `${convertTarget.fullName} · ${convertTarget.requisitionTitle}` : ''}
        footer={
          <>
            <Button size="sm" variant="subtle" tone="secondary" onClick={() => setConvertTarget(null)}>
              Cancel
            </Button>
            <Button
              size="sm"
              tone="success"
              loading={convertingCandidate}
              onClick={() => void handleConvertCandidate()}
            >
              Confirm Hire & Onboard
            </Button>
          </>
        }
      >
        <div className="row g-3">
          <div className="col-12 md:col-6">
            <TextField
              controlSize="sm"
              label="Offer Base Salary (USD)"
              type="number"
              value={convertForm.baseSalary}
              onChange={(e) => setConvertForm((p) => ({ ...p, baseSalary: e.target.value }))}
            />
          </div>
          <div className="col-12 md:col-6">
            <TextField
              controlSize="sm"
              label="Start Date"
              type="date"
              value={convertForm.hireDate}
              onChange={(e) => setConvertForm((p) => ({ ...p, hireDate: e.target.value }))}
            />
          </div>
          <div className="col-12">
            <SelectField
              controlSize="sm"
              label="Reporting Manager"
              value={convertForm.managerId}
              onChange={(e) => setConvertForm((p) => ({ ...p, managerId: e.target.value }))}
              options={[
                { value: '', label: 'None / Executive' },
                ...employees.map((e) => ({ value: e.id, label: `${e.fullName} (${e.role})` })),
              ]}
            />
          </div>
        </div>
      </Modal>

      <Modal
        open={scorecardModalOpen}
        onClose={() => setScorecardModalOpen(false)}
        size="md"
        headerTone="primary"
        title="Log Interview Scorecard"
        footer={
          <>
            <Button size="sm" variant="subtle" tone="secondary" onClick={() => setScorecardModalOpen(false)}>
              Cancel
            </Button>
            <Button size="sm" tone="primary" loading={savingScorecard} onClick={() => void handleSaveScorecard()}>
              Save Scorecard
            </Button>
          </>
        }
      >
        <div className="row g-3">
          <div className="col-12 md:col-6">
            <SelectField
              controlSize="sm"
              label="Candidate"
              value={scorecardForm.candidateId}
              onChange={(e) => setScorecardForm((p) => ({ ...p, candidateId: e.target.value }))}
              options={candidates.map((c) => ({ value: c.id, label: `${c.fullName} · ${c.requisitionTitle}` }))}
            />
          </div>
          <div className="col-12 md:col-6">
            <TextField
              controlSize="sm"
              label="Interview Round"
              value={scorecardForm.roundName}
              onChange={(e) => setScorecardForm((p) => ({ ...p, roundName: e.target.value }))}
            />
          </div>
          <div className="col-12 md:col-6">
            <TextField
              controlSize="sm"
              label="Interviewer Name"
              value={scorecardForm.interviewerName}
              onChange={(e) => setScorecardForm((p) => ({ ...p, interviewerName: e.target.value }))}
            />
          </div>
          <div className="col-12 md:col-6">
            <SelectField
              controlSize="sm"
              label="Recommendation"
              value={scorecardForm.recommendation}
              onChange={(e) => setScorecardForm((p) => ({ ...p, recommendation: e.target.value }))}
              options={[
                { value: 'Strong Hire', label: 'Strong Hire' },
                { value: 'Hire', label: 'Hire' },
                { value: 'Hold', label: 'Hold' },
                { value: 'No Hire', label: 'No Hire' },
              ]}
            />
          </div>
          <div className="col-4">
            <SelectField
              controlSize="sm"
              label="Technical"
              value={scorecardForm.technicalScore}
              onChange={(e) => setScorecardForm((p) => ({ ...p, technicalScore: e.target.value }))}
              options={['5', '4', '3', '2', '1'].map((v) => ({ value: v, label: `${v} / 5` }))}
            />
          </div>
          <div className="col-4">
            <SelectField
              controlSize="sm"
              label="Communication"
              value={scorecardForm.communicationScore}
              onChange={(e) => setScorecardForm((p) => ({ ...p, communicationScore: e.target.value }))}
              options={['5', '4', '3', '2', '1'].map((v) => ({ value: v, label: `${v} / 5` }))}
            />
          </div>
          <div className="col-4">
            <SelectField
              controlSize="sm"
              label="Problem Solving"
              value={scorecardForm.problemSolvingScore}
              onChange={(e) => setScorecardForm((p) => ({ ...p, problemSolvingScore: e.target.value }))}
              options={['5', '4', '3', '2', '1'].map((v) => ({ value: v, label: `${v} / 5` }))}
            />
          </div>
          <div className="col-12">
            <TextField
              controlSize="sm"
              label="Panel Notes"
              value={scorecardForm.notes}
              onChange={(e) => setScorecardForm((p) => ({ ...p, notes: e.target.value }))}
            />
          </div>
        </div>
      </Modal>

      <Modal
        open={offerModalOpen}
        onClose={() => setOfferModalOpen(false)}
        size="md"
        headerTone="primary"
        title="Configure CTC Offer & Pre-Boarding"
        footer={
          <>
            <Button size="sm" variant="subtle" tone="secondary" onClick={() => setOfferModalOpen(false)}>
              Cancel
            </Button>
            <Button size="sm" tone="primary" loading={savingOffer} onClick={() => void handleSaveOffer()}>
              Dispatch CTC Offer
            </Button>
          </>
        }
      >
        <div className="row g-3">
          <div className="col-12">
            <SelectField
              controlSize="sm"
              label="Candidate"
              value={offerForm.candidateId}
              onChange={(e) => setOfferForm((p) => ({ ...p, candidateId: e.target.value }))}
              options={candidates.map((c) => ({ value: c.id, label: `${c.fullName} · ${c.requisitionTitle}` }))}
            />
          </div>
          <div className="col-12 md:col-4">
            <TextField
              controlSize="sm"
              label="Base Salary (USD)"
              type="number"
              value={offerForm.baseSalary}
              onChange={(e) => setOfferForm((p) => ({ ...p, baseSalary: e.target.value }))}
            />
          </div>
          <div className="col-12 md:col-4">
            <TextField
              controlSize="sm"
              label="Variable Pay (USD)"
              type="number"
              value={offerForm.variablePay}
              onChange={(e) => setOfferForm((p) => ({ ...p, variablePay: e.target.value }))}
            />
          </div>
          <div className="col-12 md:col-4">
            <TextField
              controlSize="sm"
              label="Signing Bonus (USD)"
              type="number"
              value={offerForm.signingBonus}
              onChange={(e) => setOfferForm((p) => ({ ...p, signingBonus: e.target.value }))}
            />
          </div>
          <div className="col-12 md:col-6">
            <TextField
              controlSize="sm"
              label="Proposed Joining Date"
              type="date"
              value={offerForm.proposedJoiningDate}
              onChange={(e) => setOfferForm((p) => ({ ...p, proposedJoiningDate: e.target.value }))}
            />
          </div>
          <div className="col-12 md:col-6">
            <TextField
              controlSize="sm"
              label="Pre-Boarding Progress (%)"
              type="number"
              value={offerForm.preBoardingProgressPercent}
              onChange={(e) => setOfferForm((p) => ({ ...p, preBoardingProgressPercent: e.target.value }))}
            />
          </div>
          <div className="col-12">
            <TextField
              controlSize="sm"
              label="Pre-Boarding Notes"
              value={offerForm.preBoardingNotes}
              onChange={(e) => setOfferForm((p) => ({ ...p, preBoardingNotes: e.target.value }))}
            />
          </div>
        </div>
      </Modal>
    </div>
  );
}
