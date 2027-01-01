import { FormattedMessage } from '@umijs/max';
import { Alert, Button, Skeleton } from 'antd';

type Props = {
  loading: boolean;
  error: Error | null;
  conflict?: boolean;
  onRetry: () => void;
};

export default function RoleLoadState({
  loading,
  error,
  conflict,
  onRetry,
}: Props) {
  if (loading || (!error && !conflict)) return <Skeleton active />;
  return (
    <Alert
      type="error"
      showIcon
      title={
        <FormattedMessage
          id={
            error ? 'role.form.loadFailed' : 'role.assignPermissions.conflict'
          }
        />
      }
      description={error?.message}
      action={
        <Button size="small" onClick={onRetry}>
          <FormattedMessage id="common.button.retry" />
        </Button>
      }
    />
  );
}
