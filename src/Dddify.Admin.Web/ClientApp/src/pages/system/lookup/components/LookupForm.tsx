import {
  DrawerForm,
  ProFormText,
  ProFormTextArea,
} from '@ant-design/pro-components';
import { useMutation } from '@tanstack/react-query';
import { FormattedMessage } from '@umijs/max';

import { useActionMessage } from '@/hooks/useActionMessage';
import { createLookup, updateLookup } from '@/services/v1/lookup';
import {
  lowerCaseCodeRule,
  noSpecialNoSpaceRule,
  requiredRule,
} from '@/utils/rules';

type LookupFormValues = {
  code: string;
  name: string;
  description?: string | null;
};

type Props = {
  lookup?: API.LookupDto;
  onClose: () => void;
  onSuccess: () => void;
};

export default function LookupForm({ lookup, onClose, onSuccess }: Props) {
  const { contextHolder, createMessage, updateMessage } = useActionMessage();
  const notify = lookup ? updateMessage : createMessage;
  const save = useMutation({
    mutationFn: ({ name, code, description }: LookupFormValues) =>
      lookup
        ? updateLookup({ id: lookup.id }, { name, description })
        : createLookup({ name, code, description }),
  });
  return (
    <>
      {contextHolder}
      <DrawerForm<LookupFormValues>
        open
        width={480}
        layout="vertical"
        autoComplete="off"
        title={
          <FormattedMessage
            id={lookup ? 'lookup.action.edit' : 'lookup.action.create'}
          />
        }
        onOpenChange={(open) => {
          if (!open) onClose();
        }}
        onFinish={async (values) => {
          if (save.isPending || !notify(await save.mutateAsync(values)))
            return false;
          onSuccess();
          return true;
        }}
        submitter={{
          searchConfig: {
            submitText: <FormattedMessage id="common.button.save" />,
          },
          submitButtonProps: { loading: save.isPending },
        }}
        drawerProps={{ destroyOnHidden: true, mask: { closable: false } }}
      >
        <ProFormText
          name="name"
          initialValue={lookup?.name}
          label={<FormattedMessage id="lookup.label.name" />}
          fieldProps={{
            showCount: true,
            maxLength: 20,
          }}
          rules={[requiredRule, noSpecialNoSpaceRule]}
        />

        <ProFormText
          name="code"
          initialValue={lookup?.code}
          label={<FormattedMessage id="lookup.label.code" />}
          tooltip={<FormattedMessage id="lookup.label.code.tooltip" />}
          disabled={!!lookup}
          fieldProps={{
            showCount: true,
            maxLength: 20,
          }}
          rules={[requiredRule, lowerCaseCodeRule]}
        />

        <ProFormTextArea
          name="description"
          initialValue={lookup?.description}
          label={<FormattedMessage id="lookup.label.description" />}
          fieldProps={{
            showCount: true,
            maxLength: 100,
            autoSize: {
              minRows: 3,
              maxRows: 5,
            },
          }}
        />
      </DrawerForm>
    </>
  );
}
