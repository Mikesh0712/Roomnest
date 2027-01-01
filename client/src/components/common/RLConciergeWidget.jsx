import React, { useState, useRef, useEffect } from 'react';
import { useApp } from '../../context/AppContext';
import { sendAssistantMessageApi, sendAssistantFeedbackApi } from '../../services/api';
import { PropertyMediaPlaceholder } from './PropertyMediaPlaceholder';
import {
  MessageCircle,
  X,
  Send,
  ThumbsUp,
  ThumbsDown,
  ShieldCheck,
  MapPin,
  Calendar,
  ExternalLink,
  SlidersHorizontal
} from 'lucide-react';

const QUICK_PROMPTS = [
  'Girls PG in Delhi under ₹15k',
  'Budget rooms in Pune under ₹9k',
  'Safest PGs in Bengaluru',
  'Rooms in Bhubaneswar'
];

export const RLConciergeWidget = () => {
  const {
    listings,
    selectedCity,
    filters,
    setSelectedProperty,
    setActiveListing,
    setPropertyModalOpen,
    setBookingModalListing,
    showToast
  } = useApp();

  const [isOpen, setIsOpen] = useState(false);
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const [messages, setMessages] = useState([
    {
      id: 'welcome',
      sender: 'bot',
      text: 'Hi! Tell me your target city, budget, or room preference — our Q-Learning policy engine ranks verified RoomNest stays and adapts from your feedback.',
      recommendations: [],
      policy: null,
      feedbackGiven: null
    }
  ]);

  const scrollRef = useRef(null);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, isOpen]);

  const handleSend = async (promptText) => {
    const query = (promptText ?? input).trim();
    if (!query || sending) return;

    const userMsg = { id: `u-${Date.now()}`, sender: 'user', text: query };
    setMessages((prev) => [...prev, userMsg]);
    if (!promptText) setInput('');
    setSending(true);

    try {
      const res = await sendAssistantMessageApi({
        message: query,
        city: selectedCity,
        maxRent: filters?.maxRent || 0
      });
      const data = res?.data || {};
      setMessages((prev) => [
        ...prev,
        {
          id: `b-${Date.now()}`,
          sender: 'bot',
          text: data.reply || 'Here are verified RoomNest matches for you:',
          recommendations: data.recommendations || [],
          policy: data.policy || null,
          feedbackGiven: null
        }
      ]);
    } catch (err) {
      setMessages((prev) => [
        ...prev,
        {
          id: `e-${Date.now()}`,
          sender: 'bot',
          text: `Could not reach the recommendation service (${err.message}). Please try again.`,
          recommendations: [],
          policy: null,
          feedbackGiven: null
        }
      ]);
    } finally {
      setSending(false);
    }
  };

  const applyRlReward = async (msgId, policy, eventType) => {
    if (!policy?.stateKey || !policy?.chosenAction) return;
    try {
      const res = await sendAssistantFeedbackApi({
        stateKey: policy.stateKey,
        action: policy.chosenAction,
        eventType
      });
      const updated = res?.data;
      setMessages((prev) =>
        prev.map((m) =>
          m.id === msgId
            ? {
                ...m,
                feedbackGiven: eventType,
                policy: updated
                  ? {
                      ...m.policy,
                      qValue: updated.updatedQValue,
                      totalEpisodes: updated.totalEpisodes,
                      epsilon: updated.epsilon
                    }
                  : m.policy
              }
            : m
        )
      );
      if (eventType === 'helpful' || eventType === 'not_relevant') {
        showToast(
          eventType === 'helpful'
            ? `RL Policy reinforced (+1.0 reward · Q=${updated?.updatedQValue})`
            : `RL Policy adjusted (-0.8 reward · exploring better match)`
        );
      }
    } catch {}
  };

  const openRecommendedProperty = (rec, msgId, policy, actionType = 'detail') => {
    const fullListing = listings.find((l) => l.id === rec.id) || {
      ...rec,
      ownerInfo: { name: 'RoomNest Partner Residence', type: 'Managed Residence' }
    };
    if (policy) {
      applyRlReward(msgId, policy, actionType === 'visit' ? 'visit_booked' : 'property_clicked');
    }
    setIsOpen(false);
    if (actionType === 'visit') {
      setBookingModalListing(fullListing);
    } else {
      setSelectedProperty(fullListing);
      setActiveListing(fullListing);
      setPropertyModalOpen(true);
    }
  };

  return (
    <div style={{ position: 'fixed', bottom: 22, right: 22, zIndex: 950 }}>
      {!isOpen ? (
        <button
          type="button"
          onClick={() => setIsOpen(true)}
          id="rl-concierge-toggle"
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 10,
            padding: '12px 18px',
            borderRadius: 999,
            border: '1px solid rgba(45, 212, 191, 0.4)',
            background: 'linear-gradient(135deg, #0f172a, #0d9488)',
            color: 'white',
            fontWeight: 700,
            fontSize: 13,
            boxShadow: '0 12px 28px rgba(13, 148, 136, 0.35)',
            cursor: 'pointer'
          }}
        >
          <MessageCircle size={18} />
          <span>RoomNest Concierge</span>
          <span
            style={{
              fontSize: 10,
              padding: '2px 7px',
              borderRadius: 999,
              background: 'rgba(255,255,255,0.18)',
              letterSpacing: 0.4
            }}
          >
            RL Engine
          </span>
        </button>
      ) : (
        <div
          style={{
            width: 'min(390px, calc(100vw - 28px))',
            height: 'min(540px, calc(100vh - 90px))',
            background: 'var(--surface)',
            border: '1px solid var(--border-col)',
            borderRadius: 20,
            boxShadow: '0 24px 55px rgba(15, 23, 42, 0.32)',
            display: 'flex',
            flexDirection: 'column',
            overflow: 'hidden'
          }}
        >
          {/* Header */}
          <div
            style={{
              padding: '14px 16px',
              background: 'linear-gradient(135deg, #0f172a, #115e59)',
              color: 'white',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between'
            }}
          >
            <div>
              <div style={{ fontSize: 14, fontWeight: 800, display: 'flex', alignItems: 'center', gap: 6 }}>
                <SlidersHorizontal size={15} color="#5eead4" />
                <span>RoomNest Concierge</span>
              </div>
              <div style={{ fontSize: 10.5, color: '#cbd5e1', marginTop: 2 }}>
                Reinforcement Learning (Q-Learning · UCB1)
              </div>
            </div>
            <button
              type="button"
              onClick={() => setIsOpen(false)}
              aria-label="Close concierge"
              style={{
                background: 'rgba(255,255,255,0.14)',
                border: 'none',
                borderRadius: 999,
                width: 28,
                height: 28,
                color: 'white',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center'
              }}
            >
              <X size={15} />
            </button>
          </div>

          {/* Messages */}
          <div
            ref={scrollRef}
            style={{
              flex: 1,
              overflowY: 'auto',
              padding: 14,
              display: 'flex',
              flexDirection: 'column',
              gap: 12,
              background: 'var(--surface-2)'
            }}
          >
            {messages.map((msg) => (
              <div
                key={msg.id}
                style={{
                  alignSelf: msg.sender === 'user' ? 'flex-end' : 'flex-start',
                  maxWidth: msg.sender === 'user' ? '82%' : '94%'
                }}
              >
                <div
                  style={{
                    padding: '10px 13px',
                    borderRadius: msg.sender === 'user' ? '14px 14px 4px 14px' : '14px 14px 14px 4px',
                    background: msg.sender === 'user' ? 'var(--teal)' : 'var(--surface)',
                    color: msg.sender === 'user' ? 'white' : 'var(--text-primary)',
                    border: msg.sender === 'user' ? 'none' : '1px solid var(--border-col)',
                    fontSize: 12.5,
                    lineHeight: 1.45
                  }}
                >
                  {msg.text}
                </div>

                {/* Inline Matched Property Cards */}
                {msg.recommendations && msg.recommendations.length > 0 && (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 8, marginTop: 8 }}>
                    {msg.recommendations.map((rec) => (
                      <div
                        key={rec.id}
                        style={{
                          display: 'flex',
                          gap: 10,
                          padding: 9,
                          borderRadius: 12,
                          background: 'var(--surface)',
                          border: '1px solid var(--border-col)',
                          alignItems: 'center'
                        }}
                      >
                        <div style={{ width: 58, height: 58, borderRadius: 9, overflow: 'hidden', flexShrink: 0 }}>
                          {rec.images && rec.images[0] ? (
                            <img src={rec.images[0]} alt={rec.title} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                          ) : (
                            <PropertyMediaPlaceholder city={rec.city} locality={rec.locality} propertyType={rec.propertyType} compact />
                          )}
                        </div>
                        <div style={{ flex: 1, minWidth: 0 }}>
                          <div style={{ fontSize: 12, fontWeight: 700, color: 'var(--text-primary)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                            {rec.title}
                          </div>
                          <div style={{ fontSize: 10.5, color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: 3, marginTop: 1 }}>
                            <MapPin size={10} /> {rec.locality}, {rec.city}
                          </div>
                          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginTop: 5 }}>
                            <span style={{ fontSize: 12, fontWeight: 800, color: 'var(--teal)' }}>
                              ₹{Number(rec.rent || 0).toLocaleString('en-IN')}/mo
                            </span>
                            <span style={{ fontSize: 10, fontWeight: 700, color: '#059669', display: 'flex', alignItems: 'center', gap: 2 }}>
                              <ShieldCheck size={10} /> {rec.safetyScore}/100
                            </span>
                          </div>
                          <div style={{ display: 'flex', gap: 6, marginTop: 6 }}>
                            <button
                              type="button"
                              onClick={() => openRecommendedProperty(rec, msg.id, msg.policy, 'detail')}
                              style={{
                                flex: 1, fontSize: 10.5, fontWeight: 700, padding: '4px 6px', borderRadius: 6,
                                border: '1px solid var(--border-col)', background: 'var(--surface-2)', color: 'var(--text-primary)',
                                cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 3
                              }}
                            >
                              <ExternalLink size={10} /> View
                            </button>
                            <button
                              type="button"
                              onClick={() => openRecommendedProperty(rec, msg.id, msg.policy, 'visit')}
                              style={{
                                flex: 1, fontSize: 10.5, fontWeight: 700, padding: '4px 6px', borderRadius: 6,
                                border: 'none', background: 'var(--teal)', color: 'white',
                                cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 3
                              }}
                            >
                              <Calendar size={10} /> Book Visit
                            </button>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                {/* RL Policy Telemetry & Reward Controls */}
                {msg.policy && (
                  <div
                    style={{
                      marginTop: 6,
                      padding: '6px 9px',
                      borderRadius: 9,
                      background: 'var(--surface)',
                      border: '1px solid var(--border-col)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: 6,
                      fontSize: 10
                    }}
                  >
                    <div style={{ color: 'var(--text-muted)', lineHeight: 1.3 }}>
                      <strong style={{ color: 'var(--text-sec)' }}>{msg.policy.actionLabel}</strong>
                      <div>
                        Q: {msg.policy.qValue} · Ep #{msg.policy.totalEpisodes} · ε: {msg.policy.epsilon}
                      </div>
                    </div>
                    <div style={{ display: 'flex', gap: 4 }}>
                      <button
                        type="button"
                        disabled={Boolean(msg.feedbackGiven)}
                        onClick={() => applyRlReward(msg.id, msg.policy, 'helpful')}
                        title="Helpful (+1.0 reward)"
                        style={{
                          padding: '4px 7px',
                          borderRadius: 6,
                          border: '1px solid var(--border-col)',
                          background: msg.feedbackGiven === 'helpful' ? 'rgba(16, 185, 129, 0.16)' : 'var(--surface-2)',
                          color: msg.feedbackGiven === 'helpful' ? '#059669' : 'var(--text-sec)',
                          cursor: msg.feedbackGiven ? 'default' : 'pointer',
                          display: 'flex',
                          alignItems: 'center',
                          gap: 3
                        }}
                      >
                        <ThumbsUp size={11} />
                      </button>
                      <button
                        type="button"
                        disabled={Boolean(msg.feedbackGiven)}
                        onClick={() => applyRlReward(msg.id, msg.policy, 'not_relevant')}
                        title="Refine policy (-0.8 reward)"
                        style={{
                          padding: '4px 7px',
                          borderRadius: 6,
                          border: '1px solid var(--border-col)',
                          background: msg.feedbackGiven === 'not_relevant' ? 'rgba(239, 68, 68, 0.14)' : 'var(--surface-2)',
                          color: msg.feedbackGiven === 'not_relevant' ? '#dc2626' : 'var(--text-sec)',
                          cursor: msg.feedbackGiven ? 'default' : 'pointer',
                          display: 'flex',
                          alignItems: 'center',
                          gap: 3
                        }}
                      >
                        <ThumbsDown size={11} />
                      </button>
                    </div>
                  </div>
                )}
              </div>
            ))}

            {sending && (
              <div style={{ fontSize: 11.5, color: 'var(--text-muted)', padding: '4px 6px' }}>
                Selecting best policy & ranking MongoDB stays...
              </div>
            )}
          </div>

          {/* Quick Prompt Chips */}
          <div style={{ padding: '7px 12px 0', background: 'var(--surface)', display: 'flex', gap: 6, overflowX: 'auto', borderTop: '1px solid var(--border-col)' }}>
            {QUICK_PROMPTS.map((chip) => (
              <button
                key={chip}
                type="button"
                onClick={() => handleSend(chip)}
                style={{
                  whiteSpace: 'nowrap',
                  fontSize: 10.5,
                  fontWeight: 600,
                  padding: '5px 9px',
                  borderRadius: 999,
                  border: '1px solid var(--border-col)',
                  background: 'var(--surface-2)',
                  color: 'var(--text-sec)',
                  cursor: 'pointer'
                }}
              >
                {chip}
              </button>
            ))}
          </div>

          {/* Composer */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleSend();
            }}
            style={{
              padding: '10px 12px 12px',
              background: 'var(--surface)',
              display: 'flex',
              gap: 8,
              alignItems: 'center'
            }}
          >
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask city, budget, safety score..."
              style={{
                flex: 1,
                padding: '9px 12px',
                borderRadius: 10,
                border: '1px solid var(--border-col)',
                background: 'var(--surface-2)',
                color: 'var(--text-primary)',
                fontSize: 12.5,
                outline: 'none'
              }}
            />
            <button
              type="submit"
              disabled={sending || !input.trim()}
              aria-label="Send message"
              style={{
                width: 36,
                height: 36,
                borderRadius: 10,
                border: 'none',
                background: 'var(--teal)',
                color: 'white',
                cursor: sending || !input.trim() ? 'not-allowed' : 'pointer',
                opacity: sending || !input.trim() ? 0.6 : 1,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center'
              }}
            >
              <Send size={15} />
            </button>
          </form>
        </div>
      )}
    </div>
  );
};
