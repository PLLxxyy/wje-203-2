import React, { useRef, useEffect, useState, useCallback } from 'react';
import { Card, Link } from '../types';

interface Props {
  cards: Card[];
  links: Link[];
  selectedCardId: string | null;
  onSelectCard: (id: string) => void;
  expanded: boolean;
  onToggleExpand: () => void;
}

interface NodePos {
  id: string;
  x: number;
  y: number;
  vx: number;
  vy: number;
  title: string;
}

export default function KnowledgeGraph({
  cards,
  links,
  selectedCardId,
  onSelectCard,
  expanded,
  onToggleExpand,
}: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const nodesRef = useRef<NodePos[]>([]);
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const [scale, setScale] = useState(1);
  const [dragging, setDragging] = useState(false);
  const [dragStart, setDragStart] = useState({ x: 0, y: 0 });
  const [dragNodeId, setDragNodeId] = useState<string | null>(null);
  const animRef = useRef<number>(0);
  const offsetRef = useRef(offset);
  const scaleRef = useRef(scale);
  offsetRef.current = offset;
  scaleRef.current = scale;

  // Initialize nodes
  useEffect(() => {
    const existing = new Map(nodesRef.current.map((n) => [n.id, n]));
    const newNodes: NodePos[] = cards.map((card, i) => {
      const prev = existing.get(card.id);
      if (prev) return prev;
      const angle = (2 * Math.PI * i) / Math.max(cards.length, 1);
      const r = 80 + Math.random() * 60;
      return {
        id: card.id,
        x: Math.cos(angle) * r,
        y: Math.sin(angle) * r,
        vx: 0,
        vy: 0,
        title: card.title,
      };
    });
    nodesRef.current = newNodes;
  }, [cards]);

  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const rect = canvas.getBoundingClientRect();
    canvas.width = rect.width * window.devicePixelRatio;
    canvas.height = rect.height * window.devicePixelRatio;
    ctx.scale(window.devicePixelRatio, window.devicePixelRatio);

    const cx = rect.width / 2;
    const cy = rect.height / 2;

    ctx.clearRect(0, 0, rect.width, rect.height);
    ctx.save();
    ctx.translate(cx + offsetRef.current.x, cy + offsetRef.current.y);
    ctx.scale(scaleRef.current, scaleRef.current);

    const nodes = nodesRef.current;
    const nodeMap = new Map(nodes.map((n) => [n.id, n]));

    // Draw links
    ctx.strokeStyle = '#4a5568';
    ctx.lineWidth = 1.5;
    ctx.globalAlpha = 0.6;
    for (const link of links) {
      const s = nodeMap.get(link.sourceId);
      const t = nodeMap.get(link.targetId);
      if (s && t) {
        ctx.beginPath();
        ctx.moveTo(s.x, s.y);
        ctx.lineTo(t.x, t.y);
        ctx.stroke();
      }
    }
    ctx.globalAlpha = 1;

    // Draw nodes
    for (const node of nodes) {
      const isSelected = node.id === selectedCardId;
      const connected = links.some(
        (l) => l.sourceId === node.id || l.targetId === node.id
      );

      ctx.beginPath();
      ctx.arc(node.x, node.y, isSelected ? 10 : connected ? 7 : 5, 0, Math.PI * 2);
      ctx.fillStyle = isSelected ? '#6366f1' : connected ? '#818cf8' : '#a5b4fc';
      ctx.fill();
      ctx.strokeStyle = isSelected ? '#4338ca' : '#6366f1';
      ctx.lineWidth = isSelected ? 2 : 1;
      ctx.stroke();

      // Label
      ctx.font = `${isSelected ? 'bold' : 'normal'} ${11}px system-ui, sans-serif`;
      ctx.fillStyle = '#e2e8f0';
      ctx.textAlign = 'center';
      const label = node.title.length > 12 ? node.title.slice(0, 12) + '...' : node.title;
      ctx.fillText(label, node.x, node.y + (isSelected ? 20 : 16));
    }

    ctx.restore();
  }, [links, selectedCardId]);

  // Force simulation
  useEffect(() => {
    function tick() {
      const nodes = nodesRef.current;
      const nodeMap = new Map(nodes.map((n) => [n.id, n]));

      // Repulsion
      for (let i = 0; i < nodes.length; i++) {
        for (let j = i + 1; j < nodes.length; j++) {
          const a = nodes[i];
          const b = nodes[j];
          const dx = b.x - a.x;
          const dy = b.y - a.y;
          const dist = Math.sqrt(dx * dx + dy * dy) || 1;
          const force = 500 / (dist * dist);
          const fx = (dx / dist) * force;
          const fy = (dy / dist) * force;
          if (a.id !== dragNodeId) { a.vx -= fx; a.vy -= fy; }
          if (b.id !== dragNodeId) { b.vx += fx; b.vy += fy; }
        }
      }

      // Attraction along links
      for (const link of links) {
        const s = nodeMap.get(link.sourceId);
        const t = nodeMap.get(link.targetId);
        if (s && t) {
          const dx = t.x - s.x;
          const dy = t.y - s.y;
          const dist = Math.sqrt(dx * dx + dy * dy) || 1;
          const force = (dist - 100) * 0.005;
          const fx = (dx / dist) * force;
          const fy = (dy / dist) * force;
          if (s.id !== dragNodeId) { s.vx += fx; s.vy += fy; }
          if (t.id !== dragNodeId) { t.vx -= fx; t.vy -= fy; }
        }
      }

      // Center gravity
      for (const node of nodes) {
        if (node.id === dragNodeId) continue;
        node.vx -= node.x * 0.001;
        node.vy -= node.y * 0.001;
        node.vx *= 0.9;
        node.vy *= 0.9;
        node.x += node.vx;
        node.y += node.vy;
      }

      draw();
      animRef.current = requestAnimationFrame(tick);
    }
    animRef.current = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(animRef.current);
  }, [links, dragNodeId, draw]);

  // Resize
  useEffect(() => {
    const observer = new ResizeObserver(() => draw());
    if (containerRef.current) observer.observe(containerRef.current);
    return () => observer.disconnect();
  }, [draw]);

  function screenToWorld(clientX: number, clientY: number): { wx: number; wy: number } {
    const canvas = canvasRef.current;
    if (!canvas) return { wx: 0, wy: 0 };
    const rect = canvas.getBoundingClientRect();
    const cx = rect.width / 2;
    const cy = rect.height / 2;
    return {
      wx: (clientX - rect.left - cx - offsetRef.current.x) / scaleRef.current,
      wy: (clientY - rect.top - cy - offsetRef.current.y) / scaleRef.current,
    };
  }

  function findNodeAt(wx: number, wy: number): NodePos | null {
    for (const node of nodesRef.current) {
      const dx = node.x - wx;
      const dy = node.y - wy;
      if (Math.sqrt(dx * dx + dy * dy) < 15) return node;
    }
    return null;
  }

  function handleMouseDown(e: React.MouseEvent) {
    const { wx, wy } = screenToWorld(e.clientX, e.clientY);
    const node = findNodeAt(wx, wy);
    if (node) {
      setDragNodeId(node.id);
    } else {
      setDragging(true);
    }
    setDragStart({ x: e.clientX - offset.x, y: e.clientY - offset.y });
  }

  function handleMouseMove(e: React.MouseEvent) {
    if (dragNodeId) {
      const { wx, wy } = screenToWorld(e.clientX, e.clientY);
      const node = nodesRef.current.find((n) => n.id === dragNodeId);
      if (node) {
        node.x = wx;
        node.y = wy;
        node.vx = 0;
        node.vy = 0;
      }
    } else if (dragging) {
      setOffset({
        x: e.clientX - dragStart.x,
        y: e.clientY - dragStart.y,
      });
    }
  }

  function handleMouseUp(e: React.MouseEvent) {
    if (dragNodeId) {
      const { wx, wy } = screenToWorld(e.clientX, e.clientY);
      const node = findNodeAt(wx, wy);
      if (node && node.id === dragNodeId) {
        onSelectCard(node.id);
      }
      setDragNodeId(null);
    }
    setDragging(false);
  }

  function handleWheel(e: React.WheelEvent) {
    e.preventDefault();
    const factor = e.deltaY > 0 ? 0.9 : 1.1;
    setScale((s) => Math.max(0.2, Math.min(5, s * factor)));
  }

  return (
    <div
      ref={containerRef}
      className={`knowledge-graph ${expanded ? 'expanded' : ''}`}
    >
      <div className="graph-header">
        <span className="graph-title">知识图谱</span>
        <button className="btn-icon btn-expand" onClick={onToggleExpand}>
          {expanded ? '↙' : '↗'}
        </button>
      </div>
      <canvas
        ref={canvasRef}
        className="graph-canvas"
        onMouseDown={handleMouseDown}
        onMouseMove={handleMouseMove}
        onMouseUp={handleMouseUp}
        onMouseLeave={() => { setDragging(false); setDragNodeId(null); }}
        onWheel={handleWheel}
      />
      <div className="graph-controls">
        <button onClick={() => setScale((s) => Math.min(5, s * 1.2))}>+</button>
        <span>{Math.round(scale * 100)}%</span>
        <button onClick={() => setScale((s) => Math.max(0.2, s * 0.8))}>-</button>
        <button onClick={() => { setScale(1); setOffset({ x: 0, y: 0 }); }}>重置</button>
      </div>
    </div>
  );
}
