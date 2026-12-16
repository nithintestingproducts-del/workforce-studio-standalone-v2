import { Icon } from '@freshworks/dew-components';
import { Card } from '../../../../components/ui';
import type { HelpArticle } from './types';

/** A row of short help articles. Each opens in a sheet. */
export function HelpArticleCards({
  articles,
  onOpen,
}: {
  articles: HelpArticle[];
  onOpen: (article: HelpArticle) => void;
}) {
  return (
    <div className="ovw-grid-3">
      {articles.map((article) => (
        <Card
          key={article.id}
          as="button"
          interactive
          className="ovw-help m-press"
          onClick={() => onOpen(article)}
        >
          <span className="ovw-help-meta">
            <Icon name={article.kind === 'vid' ? 'Video' : 'Article'} size="sm" color="var(--color-icon-secondary)" />
            {article.length}
          </span>
          <b>{article.title}</b>
          <span className="ovw-help-blurb">{article.blurb}</span>
        </Card>
      ))}
    </div>
  );
}
