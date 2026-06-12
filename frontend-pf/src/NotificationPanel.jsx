import React from 'react'
import {
  NotificationDrawer, NotificationDrawerHeader, NotificationDrawerBody,
  NotificationDrawerList, NotificationDrawerListItem, NotificationDrawerListItemHeader,
  NotificationDrawerListItemBody, Button, EmptyState, EmptyStateBody,
} from '@patternfly/react-core'

const VARIANT = { Critical: 'danger', Warning: 'warning', Info: 'info' }

export default function NotificationPanel({ events, onClose, onClear }) {
  const unread = (events || []).filter((e) => !e.read).length
  return (
    <NotificationDrawer>
      <NotificationDrawerHeader count={unread} onClose={onClose} title="Notifications & Events">
        <Button variant="link" isInline onClick={onClear} isDisabled={!events?.length}>Clear all</Button>
      </NotificationDrawerHeader>
      <NotificationDrawerBody>
        {(!events || events.length === 0) ? (
          <EmptyState titleText="No events" headingLevel="h4">
            <EmptyStateBody>Notifications, remediations and report runs will appear here.</EmptyStateBody>
          </EmptyState>
        ) : (
          <NotificationDrawerList>
            {events.map((e) => (
              <NotificationDrawerListItem key={e.id} variant={VARIANT[e.type] || 'info'} isRead={e.read}>
                <NotificationDrawerListItemHeader variant={VARIANT[e.type] || 'info'} title={e.title} srTitle={e.type} />
                <NotificationDrawerListItemBody timestamp={e.timestamp}>
                  {e.message} {e.target ? `· ${e.target}` : ''}
                </NotificationDrawerListItemBody>
              </NotificationDrawerListItem>
            ))}
          </NotificationDrawerList>
        )}
      </NotificationDrawerBody>
    </NotificationDrawer>
  )
}
