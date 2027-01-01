import { useState } from 'react';

import { Screen } from '@/components/layout/Screen';
import { Banner, Button, Card, Field, UiText } from '@/components/ui/primitives';
import { useGuardianPin } from './GuardianPinContext';

export default function GuardianScreen() {
  const guardian = useGuardianPin();
  const [current, setCurrent] = useState('');
  const [pin, setPin] = useState('');
  const [confirm, setConfirm] = useState('');
  const [message, setMessage] = useState('');
  const [saving, setSaving] = useState(false);
  const valid = /^\d{6,12}$/.test(pin);

  async function savePin() {
    setSaving(true);
    try {
      if (guardian.configured && !(await guardian.verify(current))) {
        setMessage('The current PIN is incorrect or temporarily locked.');
      } else if (!valid || pin !== confirm) {
        setMessage('Enter matching PINs with 6 to 12 digits.');
      } else {
        await guardian.setPin(guardian.configured ? current : null, pin);
        setCurrent(''); setPin(''); setConfirm(''); setMessage('Guardian PIN saved on this Android device.');
      }
    } catch (cause) {
      const detail = cause instanceof Error ? cause.message : 'Unknown error';
      console.error('Guardian PIN save failed', cause);
      setMessage(__DEV__ ? `Could not save the guardian PIN: ${detail}` : 'Could not save the guardian PIN. Protected changes remain unavailable.');
    } finally { setSaving(false); }
  }

  return <Screen>
    <UiText variant="display">Guardian protection</UiText>
    <UiText muted>Set a device-only PIN to approve changes to app selection and daily budget.</UiText>
    <Card title={guardian.configured ? 'Change guardian PIN' : 'Set guardian PIN'}>
      {!guardian.available ? <Banner message="Secure guardian authorization requires the Android development build. Protected changes are disabled." tone="warning" /> : null}
      {guardian.configured ? <Field label="Current PIN" value={current} onChangeText={setCurrent} keyboardType="number-pad" secureTextEntry maxLength={12} /> : null}
      <Field label="New PIN (6 to 12 digits)" value={pin} onChangeText={setPin} keyboardType="number-pad" secureTextEntry maxLength={12} />
      <Field label="Confirm new PIN" value={confirm} onChangeText={setConfirm} keyboardType="number-pad" secureTextEntry maxLength={12} />
      <Button label={saving ? 'Saving…' : 'Save guardian PIN'} onPress={savePin} disabled={!guardian.available || saving || !valid || pin !== confirm || (guardian.configured && current.length < 6)} />
      {message ? <Banner message={message} tone={message.startsWith('Guardian PIN saved') ? 'success' : 'danger'} /> : null}
      <UiText variant="caption" muted>Five incorrect attempts pause PIN checks for 30 seconds. If the PIN is forgotten, verified adult recovery is not implemented yet.</UiText>
    </Card>
  </Screen>;
}
