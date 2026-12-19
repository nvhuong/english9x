import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { LearnerHomePage } from './LearnerHomePage';

describe('LearnerHomePage interactive widgets', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('fetches live exercises from /api/practice/exercises, checks answer via /api/practice/check, awards XP and advances', async () => {
    const fetchSpy = vi.spyOn(globalThis, 'fetch').mockImplementation(async (input) => {
      const url = typeof input === 'string' ? input : input instanceof URL ? input.toString() : input.url;
      if (url.startsWith('/api/practice/exercises')) {
        return new Response(
          JSON.stringify([
            {
              versionId: '11111111-1111-4111-8111-111111111111',
              questionId: '22222222-2222-4222-8222-222222222222',
              examCode: 'TOEIC',
              sectionCode: 'P5',
              skill: 'READING',
              typeCode: 'TOEIC_P5_INCOMPLETE_SENTENCE',
              typeName: 'Part 5 Incomplete Sentences',
              interactionKind: 'MCQ_SINGLE',
              autoScored: true,
              points: 1,
              content: {
                stem: 'Customer satisfaction remains our highest ___ this year.',
                options: [
                  { key: 'A', text: 'priority' },
                  { key: 'B', text: 'prioritize' },
                  { key: 'C', text: 'prioritized' },
                  { key: 'D', text: 'prioritizing' },
                ],
              },
            },
            {
              versionId: '33333333-3333-4333-8333-333333333333',
              questionId: '44444444-4444-4444-8444-444444444444',
              examCode: 'IELTS',
              sectionCode: 'READING',
              skill: 'READING',
              typeCode: 'IELTS_R_IDENTIFYING_INFORMATION',
              typeName: 'Reading: identifying information (True/False/Not Given)',
              interactionKind: 'TRUE_FALSE_NG',
              autoScored: true,
              points: 1,
              content: {
                statement: 'Urban green roofs lower summer cooling costs.',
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
            correctAnswer: 'A',
            explanation: 'Sau tính từ so sánh nhất cần danh từ priority.',
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } },
        );
      }
      return new Response('Not found', { status: 404 });
    });

    const user = userEvent.setup();
    render(
      <MemoryRouter>
        <LearnerHomePage />
      </MemoryRouter>,
    );

    expect(await screen.findByText('+0 XP')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /A\s*priority/i }));
    expect(await screen.findByText('+50 XP')).toBeInTheDocument();
    expect(screen.getByRole('status')).toHaveTextContent(/priority/i);
    expect(fetchSpy).toHaveBeenCalledWith(
      '/api/practice/check',
      expect.objectContaining({ method: 'POST' }),
    );

    await user.click(screen.getByRole('button', { name: /Câu tiếp theo/i }));
    expect(screen.getByText(/Urban green roofs lower summer cooling costs/i)).toBeInTheDocument();
  });

  it('switches the goal planner between TOEIC and IELTS and updates the recommended course link', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response(JSON.stringify([]), { status: 200, headers: { 'Content-Type': 'application/json' } }),
    );
    const user = userEvent.setup();
    render(
      <MemoryRouter>
        <LearnerHomePage />
      </MemoryRouter>,
    );

    expect(screen.getByRole('link', { name: /Xem khoá TOEIC phù hợp/i })).toHaveAttribute('href', '/courses?exam=TOEIC');

    await user.click(screen.getByRole('button', { name: /IELTS 4 Kỹ năng/i }));
    expect(screen.getByRole('link', { name: /Xem khoá IELTS phù hợp/i })).toHaveAttribute('href', '/courses?exam=IELTS');
  });
});
