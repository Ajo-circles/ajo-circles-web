import { EmptyState } from '@/components/states';
import { ButtonLink } from '@/components/ui';

export default function NotFound() {
  return (
    <EmptyState title="Page not found" action={<ButtonLink href="/">Go home</ButtonLink>}>
      The link may be mistyped, or the page may have moved.
    </EmptyState>
  );
}
