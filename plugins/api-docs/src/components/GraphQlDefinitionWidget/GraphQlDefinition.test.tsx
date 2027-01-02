/*
 * Copyright 2020 The Backstage Authors
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *     http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */
import { renderInTestApp } from '@backstage/test-utils';
import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { GraphQlDefinition } from './GraphQlDefinition';

const definition = `
scalar JSON

directive @auth(role: String) on FIELD_DEFINITION

"""Everything about films"""
schema {
  query: Root
}

type Root {
  """Find **films**"""
  films(
    """How many to return"""
    first: Int = 10
    order: [Order!]
  ): [Film!]!
  secret: String @auth(role: "admin")
  node(filter: JSON = { a: [1] }): Node
}

interface Node {
  id: ID!
}

"""A single film."""
type Film implements Node {
  id: ID!
  title: String
  name: String @deprecated(reason: "Use \`title\`")
}

enum Order {
  """Newest first"""
  NEWEST
  OLDEST
}

union Result = Film
`;

describe('<GraphQlDefinition />', () => {
  it('shows the schema and lets the user browse its types', async () => {
    const user = userEvent.setup();
    await renderInTestApp(<GraphQlDefinition definition={definition} />);

    expect(await screen.findByText('Everything about films')).toBeVisible();
    expect(screen.getByRole('heading', { name: 'Schema' })).toBeVisible();
    expect(screen.queryByRole('button', { name: 'Back' })).toBeNull();
    expect(screen.queryByText('__Schema')).toBeNull();

    await user.click(screen.getByRole('button', { name: 'Root' }));
    expect(screen.getByRole('heading', { name: 'Root' })).toHaveFocus();
    expect(await screen.findByText('How many to return')).toBeVisible();
    expect(screen.getByText('films', { selector: 'strong' })).toBeVisible();
    expect(screen.getByText('@auth(role: "admin")')).toBeVisible();
    expect(screen.getByText(/filter:/)).toHaveTextContent(
      'filter: JSON = { a: [1] }',
    );
    const [films, first, order] = screen.getAllByRole('listitem');
    expect(films).toHaveTextContent('films: [Film!]!');
    expect(first).toHaveTextContent('first: Int = 10');
    expect(order).toHaveTextContent('order: [Order!]');

    await user.click(within(order).getByRole('button', { name: 'Order' }));
    expect(await screen.findByText('Newest first')).toBeVisible();
    expect(screen.getByText('OLDEST')).toBeVisible();

    await user.click(screen.getByRole('button', { name: 'Back' }));
    await user.click(screen.getByRole('button', { name: 'Film' }));
    expect(await screen.findByText('A single film.')).toBeVisible();
    expect(screen.getByText('title', { selector: 'code' })).toBeVisible();
    expect(screen.getByText(/^Deprecated: Use/)).toBeVisible();

    await user.click(screen.getByRole('button', { name: 'Node' }));
    expect(
      screen.getByRole('heading', { name: 'Possible types' }),
    ).toBeVisible();
    expect(screen.getByRole('button', { name: 'Film' })).toBeVisible();
  });

  it('finds types and fields', async () => {
    const user = userEvent.setup();
    await renderInTestApp(<GraphQlDefinition definition={definition} />);

    await user.type(
      screen.getByRole('searchbox', { name: 'Search types and fields' }),
      'title',
    );
    await user.click(await screen.findByRole('option', { name: 'Film.title' }));

    expect(await screen.findByRole('heading', { name: 'Film' })).toBeVisible();
    const title = screen
      .getAllByRole('listitem')
      .find(item => item.textContent === 'title: String');
    expect(title).toHaveFocus();
  });

  it('starts over when another definition is shown', async () => {
    const user = userEvent.setup();
    const Apis = () => {
      const [other, setOther] = useState(false);
      return (
        <>
          <button onClick={() => setOther(true)}>Other API</button>
          <GraphQlDefinition
            definition={other ? 'type Film { length: Int }' : definition}
          />
        </>
      );
    };
    await renderInTestApp(<Apis />);

    await user.click(screen.getByRole('button', { name: 'Film' }));
    expect(screen.getByRole('heading', { name: 'Film' })).toBeVisible();

    await user.click(screen.getByRole('button', { name: 'Other API' }));
    expect(screen.getByRole('heading', { name: 'Schema' })).toBeVisible();
    expect(screen.queryByRole('button', { name: 'Back' })).toBeNull();
  });

  it('always lists an exact match in a large schema', async () => {
    const user = userEvent.setup();
    const types = Array.from({ length: 101 }, (_, i) => `scalar Issue${i}`);
    await renderInTestApp(
      <GraphQlDefinition definition={[...types, 'scalar Issue'].join('\n')} />,
    );

    await user.type(screen.getByRole('searchbox'), 'issue');

    const [first] = await screen.findAllByRole('option');
    expect(first).toHaveTextContent(/^Issue$/);
  });

  it('leaves out sections without content', async () => {
    const user = userEvent.setup();
    await renderInTestApp(
      <GraphQlDefinition definition="interface Unused { id: ID }" />,
    );
    expect(screen.queryByRole('heading', { name: 'Root types' })).toBeNull();

    await user.click(screen.getByRole('button', { name: 'Unused' }));
    expect(screen.getByRole('heading', { name: 'Fields' })).toBeVisible();
    expect(
      screen.queryByRole('heading', { name: 'Possible types' }),
    ).toBeNull();
  });
});
