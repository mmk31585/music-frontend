import { expect, test } from '@playwright/test'

import { attachMockBackend, attachTelemetry, createMockState, seedAuthSession } from '../helpers/muse-mock-backend'

test.describe('Agents 5 & 6 — Multi-User Social & Listening Party', () => {
  test('two independent browser contexts share stateful playlist & party mutations', async ({ browser }) => {
    const state = createMockState()
    const sara = state.users.get('user-sara-1')!
    const amir = state.users.get('user-amir-2')!

    const ctxA = await browser.newContext()
    const ctxB = await browser.newContext()
    await seedAuthSession(ctxA, sara)
    await seedAuthSession(ctxB, amir)
    await attachMockBackend(ctxA, state)
    await attachMockBackend(ctxB, state)

    const pageA = await ctxA.newPage()
    const pageB = await ctxB.newPage()
    const telA = attachTelemetry(pageA)
    const telB = attachTelemetry(pageB)

    await pageA.goto('/', { waitUntil: 'domcontentloaded' })
    await pageB.goto('/', { waitUntil: 'domcontentloaded' })

    // User A creates a public playlist via API in Context A
    const createdPl = await pageA.evaluate(async (tok) => {
      const res = await fetch('/api/v1/playlists', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${tok}` },
        body: JSON.stringify({ title: 'MultiUser Mix', is_public: true }),
      })
      return (await res.json()).data
    }, sara.accessToken)

    // User B (separate context) immediately sees User A's playlist
    const seenByB = await pageB.evaluate(async ({ tok, id }) => {
      const res = await fetch(`/api/v1/playlists/${id}`, {
        headers: { Authorization: `Bearer ${tok}` },
      })
      return { status: res.status, title: (await res.json()).data?.title }
    }, { tok: amir.accessToken, id: createdPl.id })

    expect(seenByB.status).toBe(200)
    expect(seenByB.title).toBe('MultiUser Mix')

    // User B cannot DELETE User A's playlist (403 ownership enforcement)
    const delByB = await pageB.evaluate(async ({ tok, id }) => {
      const res = await fetch(`/api/v1/playlists/${id}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${tok}` },
      })
      return res.status
    }, { tok: amir.accessToken, id: createdPl.id })
    expect(delByB).toBe(403)

    // Host A creates a Listening Party; Participant B reads the same party state
    const party = await pageA.evaluate(async (tok) => {
      const res = await fetch('/api/v1/social/parties', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${tok}` },
        body: JSON.stringify({ title: 'Tehran Night Party' }),
      })
      return (await res.json()).data
    }, sara.accessToken)

    const partySeenByB = await pageB.evaluate(async ({ tok, id }) => {
      const res = await fetch(`/api/v1/social/parties/${id}`, {
        headers: { Authorization: `Bearer ${tok}` },
      })
      return (await res.json()).data
    }, { tok: amir.accessToken, id: party.id })

    expect(partySeenByB.title).toBe('Tehran Night Party')
    expect(partySeenByB.currentTrackId).toBe('track-1')

    expect(telA.pageErrors).toEqual([])
    expect(telB.pageErrors).toEqual([])
    console.log(`[A5-A6] multi-user playlist + 403 ownership + party sync verified`)

    await ctxA.close()
    await ctxB.close()
  })

  test('simultaneous playlist track additions, duplicates, and permission checks (mock-backed)', async ({ browser }) => {
    const state = createMockState()
    const sara = state.users.get('user-sara-1')!
    const amir = state.users.get('user-amir-2')!

    const ctxA = await browser.newContext()
    const ctxB = await browser.newContext()
    await seedAuthSession(ctxA, sara)
    await seedAuthSession(ctxB, amir)
    await attachMockBackend(ctxA, state)
    await attachMockBackend(ctxB, state)

    const pageA = await ctxA.newPage()
    const pageB = await ctxB.newPage()
    await pageA.goto('/', { waitUntil: 'domcontentloaded' })
    await pageB.goto('/', { waitUntil: 'domcontentloaded' })

    const pl = await pageA.evaluate(async (tok) => {
      const res = await fetch('/api/v1/playlists', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${tok}` },
        body: JSON.stringify({ title: 'Concurrent Mix', is_public: true }),
      })
      return (await res.json()).data
    }, sara.accessToken)

    // Simultaneous duplicate & distinct track additions from owner A
    const [r1, r2, r3] = await Promise.all([
      pageA.evaluate(async ({ tok, id }) => {
        const res = await fetch(`/api/v1/playlists/${id}/tracks`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${tok}` },
          body: JSON.stringify({ track_id: 'track-1' }),
        })
        return res.status
      }, { tok: sara.accessToken, id: pl.id }),
      pageA.evaluate(async ({ tok, id }) => {
        const res = await fetch(`/api/v1/playlists/${id}/tracks`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${tok}` },
          body: JSON.stringify({ track_id: 'track-1' }),
        })
        return res.status
      }, { tok: sara.accessToken, id: pl.id }),
      pageB.evaluate(async ({ tok, id }) => {
        const res = await fetch(`/api/v1/playlists/${id}/tracks`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${tok}` },
          body: JSON.stringify({ track_id: 'track-2' }),
        })
        return res.status
      }, { tok: amir.accessToken, id: pl.id }),
    ])

    expect([200, 201]).toContain(r1)
    expect([200, 201, 409]).toContain(r2)
    // Non-owner B must be rejected with 403
    expect(r3).toBe(403)
    console.log(`[A5-CONC] ownerAdd=${r1} dupAdd=${r2} nonOwnerAdd=${r3}`)

    await ctxA.close()
    await ctxB.close()
  })
})
