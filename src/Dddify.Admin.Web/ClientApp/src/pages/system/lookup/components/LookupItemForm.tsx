import {
  DrawerForm,
  ProFormSelect,
  ProFormText,
} from '@ant-design/pro-components';
import { useMutation } from '@tanstack/react-query';
import { FormattedMessage } from '@umijs/max';
import { Tag } from 'antd';
import { useActionMessage } from '@/hooks/useActionMessage';
import { createLookupItem, updateLookupItem } from '@/services/v1/lookup';
import {
  lowerCaseCodeRule,
  noSpecialNoSpaceRule,
  requiredRule,
} from '@/utils/rules';
import { tagColors } from '../data';

type LookupItemFormValues = {
  value: string;
  label: string;
  color?: string | null;
};

type Props = {
  lookupId: string;
  item?: API.LookupItemDto;
  onClose: () => void;
  onSuccess: () => void;
};

export default function LookupItemForm({
  lookupId,
  item,
  onClose,
  onSuccess,
}: Props) {
  const { contextHolder, createMessage, updateMessage } = useActionMessage();
  const notify = item ? updateMessage : createMessage;
  const save = useMutation({
    mutationFn: ({ value, label, color }: LookupItemFormValues) =>
      item
        ? updateLookupItem({ id: lookupId, itemId: item.id }, { label, color })
        : createLookupItem({ id: lookupId }, { value, label, color }),
  });
  return (
    <>
      {contextHolder}
      <DrawerForm<LookupItemFormValues>
        open
        width={480}
        layout="vertical"
        autoComplete="off"
        title={
          <FormattedMessage
            id={item ? 'lookup.item.action.edit' : 'lookup.item.action.create'}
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
          name="label"
          initialValue={item?.label}
          label={<FormattedMessage id="lookup.item.label.label" />}
          fieldProps={{
            showCount: true,
            maxLength: 20,
          }}
          rules={[requiredRule, noSpecialNoSpaceRule]}
        />

        <ProFormText
          name="value"
          initialValue={item?.value}
          label={<FormattedMessage id="lookup.item.label.value" />}
          tooltip={<FormattedMessage id="lookup.item.label.value.tooltip" />}
          disabled={!!item}
          fieldProps={{
            showCount: true,
            maxLength: 20,
          }}
          rules={[requiredRule, lowerCaseCodeRule]}
        />

        <ProFormSelect
          name="color"
          initialValue={item?.color}
          label={<FormattedMessage id="lookup.item.label.color" />}
          allowClear
          options={tagColors.map((color) => ({
            label: (
              <Tag color={color} variant="filled">
                {color}
              </Tag>
            ),
            value: color,
          }))}
        />
      </DrawerForm>
    </>
  );
}
