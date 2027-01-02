import { PageContainer } from '@ant-design/pro-components';
import { FormattedMessage } from '@umijs/max';
import { Card, Empty, Grid, Skeleton, theme } from 'antd';
import { useMemo, useState } from 'react';
import LookupItemList from './components/LookupItemList';
import LookupList from './components/LookupList';
import { type LookupFilter, useLookupPages } from './queries';

export default function LookupPage() {
  const { token } = theme.useToken();
  const { lg } = Grid.useBreakpoint();
  const [filter, setFilter] = useState<LookupFilter>({});
  const [selectedId, setSelectedId] = useState<string>();
  const list = useLookupPages(filter);
  const rows = useMemo(
    () => list.data?.pages.flatMap((page) => page.items) ?? [],
    [list.data],
  );
  // 只保存选中 ID，刷新后使用最新名称，删除后自动回到第一项。
  const selected = rows.find((row) => row.id === selectedId) ?? rows[0];
  return (
    <PageContainer title={false}>
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: lg
            ? 'clamp(300px, 26%, 380px) minmax(0, 1fr)'
            : 'minmax(0, 1fr)',
          gap: token.margin,
          alignItems: 'start',
        }}
      >
        <LookupList
          rows={rows}
          list={list}
          selectedId={selected?.id}
          height={lg ? 480 : 240}
          onSelect={setSelectedId}
          onSearch={(next) => {
            setFilter(next);
            setSelectedId(undefined);
          }}
        />
        {selected ? (
          <LookupItemList key={selected.id} lookup={selected} />
        ) : (
          <Card variant="borderless">
            {list.isPending ? (
              <Skeleton active />
            ) : (
              <Empty
                image={Empty.PRESENTED_IMAGE_SIMPLE}
                description={
                  <FormattedMessage id="lookup.item.tooltip.selectLookup" />
                }
              />
            )}
          </Card>
        )}
      </div>
    </PageContainer>
  );
}
