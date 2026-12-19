import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';
import PracticeArenaPage from './PracticeArenaPage';

describe('PracticeArenaPage', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('loads types and exercises from /api/practice/* and submits an ORDERING exercise to /api/practice/check', async () => {
    const fetchSpy = vi.spyOn(globalThis, 'fetch').mockImplementation(async (input) => {
      const url = typeof input === 'string' ? input : input instanceof URL ? input.toString() : input.url;
      if (url === '/api/practice/types') {
        return new Response(
          JSON.stringify([
            {
              code: 'IELTS_R_FLOW_CHART_ORDERING',
              examCode: 'IELTS',
              sectionCode: 'READING',
              skill: 'READING',
              sectionPosition: 2,
              interactionKind: 'ORDERING',
              autoScored: true,
              name: 'Reading: process & flow-chart ordering',
              exerciseCount: 1,
            },
          ]),
          { status: 200, headers: { 'Content-Type': 'application/json' } },
        );
      }
      if (url.startsWith('/api/practice/exercises')) {
        return new Response(
          JSON.stringify([
            {
              versionId: '99999999-9999-4999-8999-999999999999',
              questionId: '88888888-8888-4888-8888-888888888888',
              examCode: 'IELTS',
              sectionCode: 'READING',
              skill: 'READING',
              typeCode: 'IELTS_R_FLOW_CHART_ORDERING',
              typeName: 'Reading: process & flow-chart ordering',
              interactionKind: 'ORDERING',
              autoScored: true,
              points: 1,
              content: {
                instruction: 'Order the stages from first to last.',
                items: [
                  { key: 'A', text: 'Condense vapour' },
                  { key: 'B', text: 'Filter seawater' },
                  { key: 'C', text: 'Store freshwater' },
                ],
              },
            },
          ]),
          { status: 200, headers: { 'Content-Type': 'application/json' } },
        );
      }
      if (url === '/api/practice/check') {
        return new Response(
          JSON.stringify({
            correct: true,
            earned: 1,
            maxPoints: 1,
            autoScored: true,
            correctAnswer: 'B, A, C',
            explanation: 'Nước biển được lọc trước khi đun bốc hơi và lưu trữ.',
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } },
        );
      }
      return new Response('Not found', { status: 404 });
    });

    const user = userEvent.setup();
    render(
      <MemoryRouter initialEntries={['/practice']}>
        <PracticeArenaPage />
      </MemoryRouter>,
    );

    expect(await screen.findByText('Order the stages from first to last.')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /Đưa mục 1 xuống/ }));
    await user.click(screen.getByRole('button', { name: 'Chấm đáp án ngay' }));

    const verdict = await screen.findByTestId('practice-verdict');
    expect(verdict).toHaveTextContent('B, A, C');
    expect(verdict).toHaveTextContent(/Nước biển được lọc trước/);
    expect(fetchSpy).toHaveBeenCalledWith(
      '/api/practice/check',
      expect.objectContaining({
        method: 'POST',
        body: JSON.stringify({
          questionVersionId: '99999999-9999-4999-8999-999999999999',
          answer: ['B', 'A', 'C'],
        }),
      }),
    );
  });
});
