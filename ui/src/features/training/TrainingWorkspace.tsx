import { useMemo, useState } from 'react';
import {
  Badge,
  Button,
  Card,
  Checkbox,
  CourseEnrollmentCard,
  EmptyState,
  Modal,
  SelectField,
  StatCard,
  Tabs,
  TextField,
} from '@oceanslate/ui';
import {
  getApiErrorMessage,
  useCompleteTrainingEnrollmentMutation,
  useCreateTrainingCourseMutation,
  useEnrollTrainingCourseMutation,
  useGetTrainingCoursesQuery,
  useGetTrainingEnrollmentsQuery,
  type EmployeeDto,
} from '../../store/hrmsApi';
import { useAppDispatch } from '../../store/hooks';
import { showToast } from '../../store/uiSlice';

interface TrainingWorkspaceProps {
  employees: EmployeeDto[];
  currentEmployeeId?: string | null;
  canManageTraining: boolean;
}

export function TrainingWorkspace({
  employees,
  currentEmployeeId,
  canManageTraining,
}: TrainingWorkspaceProps) {
  const dispatch = useAppDispatch();
  const [courseOpen, setCourseOpen] = useState(false);
  const [assignOpen, setAssignOpen] = useState(false);
  const [assignForm, setAssignForm] = useState({ courseId: '', employeeId: '' });
  const [courseForm, setCourseForm] = useState({
    code: '',
    title: '',
    category: 'Compliance',
    description: '',
    durationHours: '2',
    isMandatory: true,
    validityMonths: '12',
  });

  const { data: courses = [] } = useGetTrainingCoursesQuery();
  const { data: enrollments = [] } = useGetTrainingEnrollmentsQuery();
  const [createCourse, { isLoading: creatingCourse }] = useCreateTrainingCourseMutation();
  const [enrollCourse, { isLoading: enrolling }] = useEnrollTrainingCourseMutation();
  const [completeEnrollment] = useCompleteTrainingEnrollmentMutation();

  const myEnrollmentByCourse = useMemo(() => {
    const map = new Map<string, (typeof enrollments)[number]>();
    for (const enr of enrollments) {
      if (!currentEmployeeId || enr.employeeId === currentEmployeeId) {
        map.set(enr.courseId, enr);
      }
    }
    return map;
  }, [enrollments, currentEmployeeId]);

  const completedCount = enrollments.filter((e) => e.status === 'Completed').length;
  const complianceRate =
    enrollments.length > 0 ? Math.round((completedCount / enrollments.length) * 100) : 100;

  const handleCreateCourse = async () => {
    try {
      await createCourse({
        code: courseForm.code,
        title: courseForm.title,
        category: courseForm.category,
        description: courseForm.description,
        durationHours: Number(courseForm.durationHours) || 1,
        isMandatory: courseForm.isMandatory,
        validityMonths: courseForm.validityMonths ? Number(courseForm.validityMonths) : null,
      }).unwrap();
      setCourseOpen(false);
      setCourseForm({
        code: '',
        title: '',
        category: 'Compliance',
        description: '',
        durationHours: '2',
        isMandatory: true,
        validityMonths: '12',
      });
      dispatch(
        showToast({
          title: 'Course Published',
          body: 'Training course added to LMS catalog.',
          tone: 'success',
        })
      );
    } catch (err) {
      dispatch(
        showToast({
          title: 'Course Creation Failed',
          body: getApiErrorMessage(err, 'Verify course fields.'),
          tone: 'danger',
        })
      );
    }
  };

  const handleEnroll = async (courseId: string, employeeId?: string) => {
    try {
      await enrollCourse({ courseId, employeeId }).unwrap();
      setAssignOpen(false);
      dispatch(
        showToast({
          title: 'Enrolled',
          body: 'Training enrollment recorded.',
          tone: 'success',
        })
      );
    } catch (err) {
      dispatch(
        showToast({
          title: 'Enrollment Failed',
          body: getApiErrorMessage(err, 'Unable to enroll in course.'),
          tone: 'danger',
        })
      );
    }
  };

  return (
    <div className="d-flex flex-column gap-4">
      <div className="row g-3">
        <div className="col-12 md:col-4">
          <StatCard label="Training Catalog" value={courses.length} helperText="Active LMS courses" tone="primary" />
        </div>
        <div className="col-12 md:col-4">
          <StatCard
            label="Compliance Completion"
            value={`${complianceRate}%`}
            helperText={`${completedCount} of ${enrollments.length} completed`}
            tone="success"
          />
        </div>
        <div className="col-12 md:col-4">
          <StatCard
            label="Mandatory Modules"
            value={courses.filter((c) => c.isMandatory).length}
            helperText="Required annual certifications"
            tone="secondary"
          />
        </div>
      </div>

      {canManageTraining && (
        <div className="d-flex flex-wrap justify-content-end gap-2">
          <Button
            size="sm"
            variant="outline"
            tone="secondary"
            onClick={() => {
              setAssignForm({
                courseId: courses[0]?.id ?? '',
                employeeId: employees[0]?.id ?? '',
              });
              setAssignOpen(true);
            }}
          >
            Assign Course
          </Button>
          <Button size="sm" variant="solid" tone="primary" onClick={() => setCourseOpen(true)}>
            + Add Course
          </Button>
        </div>
      )}

      <Tabs
        variant="underline"
        items={[
          {
            id: 'catalog',
            label: `Course Catalog (${courses.length})`,
            content: (
              <div className="row g-3 pt-3">
                {courses.map((course) => {
                  const myEnr = myEnrollmentByCourse.get(course.id);
                  return (
                    <div key={course.id} className="col-12 md:col-6 lg:col-4">
                      <CourseEnrollmentCard
                        code={course.code}
                        title={course.title}
                        category={course.category}
                        durationHours={course.durationHours}
                        isMandatory={course.isMandatory}
                        description={course.description}
                        enrolledCount={course.enrolledCount}
                        myStatus={myEnr?.status ?? null}
                        progressPercent={myEnr?.progressPercent ?? 0}
                        expiresOn={myEnr?.expiresOn?.slice(0, 10)}
                        onEnroll={
                          currentEmployeeId && !myEnr
                            ? () => void handleEnroll(course.id)
                            : undefined
                        }
                        onMarkComplete={
                          myEnr && myEnr.status !== 'Completed'
                            ? () => void completeEnrollment(myEnr.id)
                            : undefined
                        }
                      />
                    </div>
                  );
                })}
              </div>
            ),
          },
          {
            id: 'tracker',
            label: `Certification Tracker (${enrollments.length})`,
            content: (
              <div className="d-flex flex-column gap-3 pt-3">
                {enrollments.length === 0 ? (
                  <EmptyState
                    title="No training enrollments"
                    description="Assign or enroll staff in courses from the catalog."
                  />
                ) : (
                  enrollments.map((enr) => (
                    <Card key={enr.id}>
                      <div className="d-flex flex-wrap align-items-center justify-content-between gap-2">
                        <div>
                          <div className="fw-semibold">
                            {enr.employeeName} ({enr.employeeCode}) · {enr.courseTitle}
                          </div>
                          <div className="small" style={{ color: 'var(--fg-3)' }}>
                            {enr.courseCode} · {enr.courseCategory}
                            {enr.expiresOn ? ` · Renew by ${enr.expiresOn.slice(0, 10)}` : ''}
                          </div>
                        </div>
                        <div className="d-flex align-items-center gap-2">
                          <Badge
                            variant="subtle"
                            tone={enr.status === 'Completed' ? 'success' : 'primary'}
                            pill
                          >
                            {enr.status} ({enr.progressPercent}%)
                          </Badge>
                          {enr.status !== 'Completed' &&
                            (canManageTraining || currentEmployeeId === enr.employeeId) && (
                              <Button
                                size="xs"
                                variant="outline"
                                tone="success"
                                onClick={() => void completeEnrollment(enr.id)}
                              >
                                Complete
                              </Button>
                            )}
                        </div>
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
        open={courseOpen}
        onClose={() => setCourseOpen(false)}
        size="md"
        headerTone="primary"
        title="Add Compliance or Training Course"
        footer={
          <>
            <Button size="sm" variant="subtle" tone="secondary" onClick={() => setCourseOpen(false)}>
              Cancel
            </Button>
            <Button size="sm" loading={creatingCourse} onClick={() => void handleCreateCourse()}>
              Publish Course
            </Button>
          </>
        }
      >
        <div className="d-flex flex-column gap-3">
          <div className="row g-2">
            <div className="col-12 sm:col-6">
              <TextField
                controlSize="sm"
                label="Course Code"
                placeholder="e.g. SEC-102"
                value={courseForm.code}
                onChange={(e) => setCourseForm((p) => ({ ...p, code: e.target.value }))}
              />
            </div>
            <div className="col-12 sm:col-6">
              <SelectField
                controlSize="sm"
                label="Category"
                value={courseForm.category}
                onChange={(e) => setCourseForm((p) => ({ ...p, category: e.target.value }))}
                options={[
                  { value: 'Security', label: 'Security' },
                  { value: 'Compliance', label: 'Compliance' },
                  { value: 'Leadership', label: 'Leadership' },
                  { value: 'Technical', label: 'Technical' },
                ]}
              />
            </div>
          </div>
          <TextField
            controlSize="sm"
            label="Course Title"
            value={courseForm.title}
            onChange={(e) => setCourseForm((p) => ({ ...p, title: e.target.value }))}
          />
          <TextField
            controlSize="sm"
            label="Summary"
            value={courseForm.description}
            onChange={(e) => setCourseForm((p) => ({ ...p, description: e.target.value }))}
          />
          <div className="row g-2">
            <div className="col-12 sm:col-6">
              <TextField
                controlSize="sm"
                type="number"
                label="Duration (Hours)"
                value={courseForm.durationHours}
                onChange={(e) => setCourseForm((p) => ({ ...p, durationHours: e.target.value }))}
              />
            </div>
            <div className="col-12 sm:col-6">
              <TextField
                controlSize="sm"
                type="number"
                label="Renewal Validity (Months)"
                value={courseForm.validityMonths}
                onChange={(e) => setCourseForm((p) => ({ ...p, validityMonths: e.target.value }))}
              />
            </div>
          </div>
          <Checkbox
            label="Mandatory compliance requirement"
            checked={courseForm.isMandatory}
            onChange={(e) => setCourseForm((p) => ({ ...p, isMandatory: e.target.checked }))}
          />
        </div>
      </Modal>

      <Modal
        open={assignOpen}
        onClose={() => setAssignOpen(false)}
        size="sm"
        headerTone="primary"
        title="Assign Course to Employee"
        footer={
          <>
            <Button size="sm" variant="subtle" tone="secondary" onClick={() => setAssignOpen(false)}>
              Cancel
            </Button>
            <Button
              size="sm"
              loading={enrolling}
              onClick={() => void handleEnroll(assignForm.courseId, assignForm.employeeId)}
            >
              Assign
            </Button>
          </>
        }
      >
        <div className="d-flex flex-column gap-3">
          <SelectField
            controlSize="sm"
            label="Course"
            value={assignForm.courseId}
            onChange={(e) => setAssignForm((p) => ({ ...p, courseId: e.target.value }))}
            options={courses.map((c) => ({ value: c.id, label: `${c.code} · ${c.title}` }))}
          />
          <SelectField
            controlSize="sm"
            label="Employee"
            value={assignForm.employeeId}
            onChange={(e) => setAssignForm((p) => ({ ...p, employeeId: e.target.value }))}
            options={employees.map((e) => ({ value: e.id, label: `${e.fullName} (${e.employeeCode})` }))}
          />
        </div>
      </Modal>
    </div>
  );
}
