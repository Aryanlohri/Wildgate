'use client';
import { Failure } from '@/components/Failure';
export default function ErrorPage({ retry }: { retry: () => void }) {
  return <Failure code={500} retry={retry} />;
}
