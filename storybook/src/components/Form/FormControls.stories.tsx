import { useState } from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import {
  Checkbox,
  RadioGroup,
  SelectField,
  Switch,
  TextField,
} from './FormControls';
import { Button } from '../Button/Button';
import { Card } from '../Card/Card';

const meta: Meta<typeof TextField> = {
  title: 'Components/Form Controls',
  component: TextField,
  tags: ['autodocs'],
  args: {
    label: 'Workspace Name',
    placeholder: 'ocean-slate-ui',
    helperText: 'Lowercase letters, numbers, and hyphens only.',
    controlSize: 'md',
  },
};

export default meta;
type Story = StoryObj<typeof TextField>;

export const Playground: Story = {};

export const ValidationAndSizes: Story = {
  render: () => (
    <div className="d-flex flex-column gap-3" style={{ maxWidth: '30rem' }}>
      <TextField label="Small Input" controlSize="sm" placeholder="Compact control" />
      <TextField
        label="Valid Email"
        type="email"
        defaultValue="team@oceanslate.dev"
        validationState="valid"
        feedback="Domain verified and active."
      />
      <TextField
        label="Invalid API Key"
        defaultValue="bad-token"
        validationState="invalid"
        feedback="API key must start with bs6_live_."
      />
      <SelectField
        label="Color Mode"
        options={[
          { value: 'auto', label: 'System (light-dark)' },
          { value: 'light', label: 'Light Mode' },
          { value: 'dark', label: 'Dark Mode (#1B262C)' },
        ]}
        helperText="Powered by Bootstrap 6 native CSS light-dark() tokens."
      />
    </div>
  ),
};

export const SelectionControls: Story = {
  render: () => {
    const [plan, setPlan] = useState('pro');
    const [notifications, setNotifications] = useState(true);

    return (
      <Card
        title="Workspace Preferences"
        subtitle="Checkboxes, switches, and radio groups"
        style={{ maxWidth: '32rem' }}
      >
        <div className="d-flex flex-column gap-3">
          <Checkbox
            label="Enable Inter SaaS font features"
            description="Applies Inter 300–800 weights with crisp tabular numerals."
            defaultChecked
          />
          <Checkbox
            label="Sync partial token overrides"
            indeterminate
          />
          <Switch
            label="Automatic dark mode"
            description="Switches canvas to #1B262C when OS prefers dark."
            checked={notifications}
            onChange={(e) => setNotifications(e.target.checked)}
          />
          <RadioGroup
            name="tier"
            legend="Deployment Target"
            value={plan}
            onChange={setPlan}
            options={[
              { value: 'starter', label: 'Starter', description: 'Core CSS & tokens' },
              { value: 'pro', label: 'Design System Pro', description: 'React + Storybook + Tokens' },
              { value: 'enterprise', label: 'Enterprise', disabled: true },
            ]}
          />
          <div className="d-flex gap-2 pt-2">
            <Button type="button">Save Preferences</Button>
            <Button type="button" variant="subtle" tone="secondary">Reset</Button>
          </div>
        </div>
      </Card>
    );
  },
};
