import type { Meta, StoryObj } from '@storybook/react';
import { ResourceAllocationCard } from './ResourceAllocationCard';

const meta: Meta<typeof ResourceAllocationCard> = {
  title: 'HRMS/ResourceAllocationCard',
  component: ResourceAllocationCard,
  tags: ['autodocs'],
};

export default meta;
type Story = StoryObj<typeof ResourceAllocationCard>;

export const BenchAvailable: Story = {
  args: {
    employeeName: 'Ananya Rao',
    employeeCode: 'EMP-1020',
    roleTitle: 'Senior Full-Stack Engineer',
    departmentName: 'Engineering',
    location: 'Remote',
    allocatedPercent: 0,
    availablePercent: 100,
    assignments: [],
    onAssignProject: () => {},
  },
};

export const PartiallyAllocated: Story = {
  args: {
    employeeName: 'Aarav Mehta',
    employeeCode: 'EMP-1001',
    roleTitle: 'Staff Frontend Architect',
    departmentName: 'Engineering',
    location: 'San Francisco',
    allocatedPercent: 60,
    availablePercent: 40,
    assignments: [
      {
        id: '1',
        projectCode: 'PRJ-101',
        projectName: 'Core Platform Modernization',
        roleOnProject: 'Frontend Lead',
        allocationPercent: 60,
        billableType: 'Billable',
        endDate: '2027-03-31',
      },
    ],
    onAssignProject: () => {},
    onReleaseAssignment: () => {},
  },
};

export const FullyAllocated: Story = {
  args: {
    employeeName: 'Priya Nair',
    employeeCode: 'EMP-1003',
    roleTitle: 'Product Designer',
    departmentName: 'Design',
    location: 'London',
    allocatedPercent: 100,
    availablePercent: 0,
    assignments: [
      {
        id: '1',
        projectCode: 'PRJ-101',
        projectName: 'Core Platform Modernization',
        roleOnProject: 'Design Systems Lead',
        allocationPercent: 50,
        billableType: 'Billable',
      },
      {
        id: '2',
        projectCode: 'PRJ-104',
        projectName: 'Mobile Self-Service v2',
        roleOnProject: 'UX Lead',
        allocationPercent: 50,
        billableType: 'Internal R&D',
      },
    ],
    onAssignProject: () => {},
    onReleaseAssignment: () => {},
  },
};

export const WithSkillMatching: Story = {
  args: {
    employeeName: 'Kenji Sato',
    employeeCode: 'EMP-1002',
    roleTitle: 'Engineering Lead',
    departmentName: 'Engineering',
    location: 'Tokyo / Remote',
    allocatedPercent: 40,
    availablePercent: 60,
    matchPercent: 100,
    skills: [
      { name: 'C# / .NET', proficiency: 'Expert', isVerified: true },
      { name: 'Azure Cloud', proficiency: 'Advanced', isVerified: true },
      { name: 'React 19', proficiency: 'Intermediate' },
    ],
    assignments: [
      {
        id: 'k1',
        projectCode: 'PRJ-101',
        projectName: 'Core Cloud Replatform',
        roleOnProject: 'Engineering Sponsor',
        allocationPercent: 40,
        billableType: 'Billable',
      },
    ],
    onAssignProject: () => {},
    onReleaseAssignment: () => {},
  },
};
