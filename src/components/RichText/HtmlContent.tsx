import React from 'react';

import styles from '@/components/MarkdownEditor/MarkdownEditor.module.scss';
import { SafeHtml } from '@/utils/sanitizeHtml';

interface HtmlContentProps {
  html: string;
  className?: string;
}

const HtmlContent: React.FC<HtmlContentProps> = ({ html, className }) => (
  <SafeHtml
    html={html || ''}
    profile="lessonRichText"
    className={className || styles.editor}
    suppressHydrationWarning
  />
);

export default HtmlContent;
