import {
  DeleteOutlined,
  EditOutlined,
  PlusOutlined,
  RollbackOutlined,
  SendOutlined,
} from '@ant-design/icons';
import type { ActionType, ProColumns } from '@ant-design/pro-components';
import { PageContainer, ProTable } from '@ant-design/pro-components';
import { useQueryClient } from '@tanstack/react-query';
import { FormattedMessage, history, useAccess, useLocation } from '@umijs/max';
import { Button, Modal, Space, Tooltip, Typography } from 'antd';
import dayjs from 'dayjs';
import type { FC } from 'react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import RowActions from '@/components/business/RowActions';
import { useActionMessage } from '@/hooks/useActionMessage';
import {
  deleteAnnouncement,
  publishAnnouncement,
  searchAnnouncements,
  withdrawAnnouncement,
} from '@/services/v1/announcement';
import AnnouncementDetail from './components/AnnouncementDetail';
import AnnouncementForm from './components/AnnouncementForm';
import {
  ANNOUNCEMENT_PERMISSIONS,
  ANNOUNCEMENT_STATUS,
  announcementAudienceValueEnum,
  announcementStatusValueEnum,
} from './data';

const { Text } = Typography;

const formatDate = (value?: string | null) =>
  value ? dayjs(value).format('YYYY-MM-DD HH:mm') : '-';

const AnnouncementPage: FC = () => {
  const access = useAccess();
  const location = useLocation();
  const queryClient = useQueryClient();
  const actionRef = useRef<ActionType | null>(null);
  const { contextHolder, publishMessage, withdrawMessage, deleteMessage } =
    useActionMessage();
  const [modalApi, modalContextHolder] = Modal.useModal();
  const [detailId, setDetailId] = useState<string>();

  useEffect(() => {
    const announcementId = new URLSearchParams(location.search).get(
      'announcementId',
    );

    if (announcementId) {
      setDetailId(announcementId);
    }
  }, [location.search]);

  const closeDetail = useCallback(() => {
    setDetailId(undefined);

    const searchParams = new URLSearchParams(location.search);
    if (!searchParams.has('announcementId')) {
      return;
    }

    searchParams.delete('announcementId');
    history.replace({
      pathname: location.pathname,
      search: searchParams.toString(),
    });
  }, [location.pathname, location.search]);

  const reloadTable = useCallback(() => {
    actionRef.current?.reload();
    queryClient.invalidateQueries({ queryKey: ['announcements'] });
  }, [queryClient]);

  const handlePublish = useCallback(
    (record: API.AnnouncementListDto) => {
      modalApi.confirm({
        title: <FormattedMessage id="announcement.confirm.publish.title" />,
        content: (
          <FormattedMessage id="announcement.confirm.publish.description" />
        ),
        okText: <FormattedMessage id="announcement.action.publish" />,

        onOk: async () => {
          const result = await publishAnnouncement({ id: record.id });
          if (publishMessage(result)) {
            reloadTable();
          }
        },
      });
    },
    [modalApi, publishMessage, reloadTable],
  );

  const handleWithdraw = useCallback(
    (record: API.AnnouncementListDto) => {
      modalApi.confirm({
        title: <FormattedMessage id="announcement.confirm.withdraw.title" />,
        content: (
          <FormattedMessage id="announcement.confirm.withdraw.description" />
        ),
        okText: <FormattedMessage id="announcement.action.withdraw" />,

        onOk: async () => {
          const result = await withdrawAnnouncement({ id: record.id });
          if (withdrawMessage(result)) {
            reloadTable();
          }
        },
      });
    },
    [modalApi, withdrawMessage, reloadTable],
  );

  const handleDelete = useCallback(
    (record: API.AnnouncementListDto) => {
      modalApi.confirm({
        title: <FormattedMessage id="announcement.confirm.delete.title" />,
        content: (
          <FormattedMessage id="announcement.confirm.delete.description" />
        ),
        okText: <FormattedMessage id="common.button.delete" />,
        okButtonProps: { danger: true },
        onOk: async () => {
          const result = await deleteAnnouncement({ id: record.id });
          if (deleteMessage(result)) {
            reloadTable();
          }
        },
      });
    },
    [modalApi, deleteMessage, reloadTable],
  );

  const columns = useMemo<ProColumns<API.AnnouncementListDto>[]>(
    () => [
      {
        title: <FormattedMessage id="announcement.label.index" />,
        dataIndex: 'index',
        valueType: 'index',
        width: 64,
        align: 'center',
        fixed: 'left',
        search: false,
      },
      {
        title: <FormattedMessage id="announcement.label.title" />,
        dataIndex: 'title',
        minWidth: 220,
        ellipsis: true,
        render: (_, record) => (
          <Space orientation="vertical" size={2}>
            <Button
              type="link"
              size="small"
              style={{ height: 'auto', padding: 0, fontWeight: 600 }}
              onClick={() => setDetailId(record.id)}
            >
              {record.title}
            </Button>
            <Tooltip title={record.summary}>
              <Text
                type="secondary"
                ellipsis
                style={{ display: 'block', maxWidth: 360 }}
              >
                {record.summary}
              </Text>
            </Tooltip>
          </Space>
        ),
      },
      {
        title: <FormattedMessage id="announcement.label.status" />,
        dataIndex: 'status',
        valueType: 'select',
        width: 120,
        valueEnum: announcementStatusValueEnum,
      },
      {
        title: <FormattedMessage id="announcement.label.audienceType" />,
        dataIndex: 'audienceType',
        width: 140,
        search: false,
        render: (_, record) => {
          const option =
            announcementAudienceValueEnum[
              record.audienceType as keyof typeof announcementAudienceValueEnum
            ];

          return option?.text ?? record.audienceType;
        },
      },
      {
        title: <FormattedMessage id="announcement.label.createdAt" />,
        dataIndex: 'createdAt',
        width: 170,
        search: false,
        render: (_, record) => formatDate(record.createdAt),
      },
      {
        title: <FormattedMessage id="announcement.label.publishedAt" />,
        dataIndex: 'publishedAt',
        width: 170,
        search: false,
        render: (_, record) => formatDate(record.publishedAt),
      },
      {
        title: <FormattedMessage id="announcement.label.withdrawnAt" />,
        dataIndex: 'withdrawnAt',
        width: 170,
        search: false,
        render: (_, record) => formatDate(record.withdrawnAt),
      },
      {
        title: <FormattedMessage id="announcement.label.option" />,
        dataIndex: 'option',
        valueType: 'option',
        hideInTable: !access.hasAny(
          ANNOUNCEMENT_PERMISSIONS.update,
          ANNOUNCEMENT_PERMISSIONS.publish,
          ANNOUNCEMENT_PERMISSIONS.withdraw,
          ANNOUNCEMENT_PERMISSIONS.delete,
        ),
        fixed: 'right',
        width: 260,
        render: (_, record) => {
          const isDraft = record.status === ANNOUNCEMENT_STATUS.Draft;
          const isPublished = record.status === ANNOUNCEMENT_STATUS.Published;

          return (
            <RowActions
              items={[
                {
                  key: 'update',
                  permission: ANNOUNCEMENT_PERMISSIONS.update,
                  visible: isDraft,
                  render: (
                    <AnnouncementForm
                      trigger={
                        <Button
                          type="link"
                          size="small"
                          icon={<EditOutlined />}
                        >
                          <FormattedMessage id="common.button.update" />
                        </Button>
                      }
                      announcement={record}
                      onSuccess={reloadTable}
                    />
                  ),
                },
                {
                  key: 'publish',
                  permission: ANNOUNCEMENT_PERMISSIONS.publish,
                  visible: isDraft,
                  icon: <SendOutlined />,
                  label: <FormattedMessage id="announcement.action.publish" />,
                  onClick: () => handlePublish(record),
                },
                {
                  key: 'withdraw',
                  permission: ANNOUNCEMENT_PERMISSIONS.withdraw,
                  visible: isPublished,
                  icon: <RollbackOutlined />,
                  label: <FormattedMessage id="announcement.action.withdraw" />,
                  onClick: () => handleWithdraw(record),
                },
                {
                  key: 'delete',
                  permission: ANNOUNCEMENT_PERMISSIONS.delete,
                  visible: !isPublished,
                  icon: <DeleteOutlined />,
                  label: <FormattedMessage id="common.button.delete" />,
                  onClick: () => handleDelete(record),
                  danger: true,
                },
              ]}
            />
          );
        },
      },
    ],
    [access, handlePublish, handleWithdraw, handleDelete, reloadTable],
  );

  return (
    <PageContainer title={false}>
      {contextHolder}
      {modalContextHolder}
      <ProTable<API.AnnouncementListDto, API.SearchAnnouncementsParams>
        actionRef={actionRef}
        columns={columns}
        rowKey="id"
        scroll={{ x: 'max-content' }}
        search={{ labelWidth: 120 }}
        pagination={{ showSizeChanger: true }}
        request={async (params) => {
          const { current, pageSize, ...rest } =
            params as API.SearchAnnouncementsParams & {
              current?: number;
              pageSize?: number;
            };
          const { success, data } = await searchAnnouncements({
            ...rest,
            Current: current,
            PageSize: pageSize,
          });

          return {
            data: data?.items ?? [],
            total: data?.total ?? 0,
            success: success ?? false,
          };
        }}
        headerTitle={
          <Space>
            {access.has(ANNOUNCEMENT_PERMISSIONS.create) && (
              <AnnouncementForm
                trigger={
                  <Button type="primary" icon={<PlusOutlined />}>
                    <FormattedMessage id="common.button.create" />
                  </Button>
                }
                onSuccess={reloadTable}
              />
            )}
          </Space>
        }
      />

      <AnnouncementDetail
        id={detailId}
        open={Boolean(detailId)}
        onOpenChange={(open) => {
          if (!open) {
            closeDetail();
          }
        }}
      />
    </PageContainer>
  );
};

export default AnnouncementPage;
