import { MDXRemote } from 'next-mdx-remote-client/rsc';
import { formattedMDXComponents } from '@/mdx-components';
import { components } from '@/utils/data';
import styles from './PageTitle.module.css';

export const PageTitle = ({
  title,
  description,
}: {
  title: string;
  description: string;
}) => {
  const component = components.find(item => item.title === title);
  return (
    <div className={styles.container}>
      <MDXRemote
        components={formattedMDXComponents}
        source={`# ${title}\n\n${description}`}
      />
      {component && (
        <code className={styles.importLine}>
          {`import { ${title} } from '${
            component.packageName ?? '@backstage/ui'
          }';`}
        </code>
      )}
    </div>
  );
};
