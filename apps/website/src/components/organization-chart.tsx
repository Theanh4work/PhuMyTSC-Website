"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import type { PointerEvent } from "react";
import type { Personnel } from "@/data/personnel";
import { personnel } from "@/data/personnel";
import { organizationNodes, organizationRelationships } from "@/data/organization";
import type { OrganizationNode } from "@/data/organization";
import { PersonnelProfileDialog } from "@/components/personnel-profile-dialog";

const SVG_WIDTH = 1520;
const NODE_WIDTH = 240;
const NODE_HEIGHT = 88;
const DEPARTMENT_HEIGHT = 100;
const TEAM_HEIGHT = 50;
const TEAM_GAP = 12;
const VISIBLE_HEIGHT = 700;
const DEPARTMENTS = organizationNodes.filter((node) => node.nodeType === "department");
const TEAMS_BY_DEPARTMENT = new Map(DEPARTMENTS.map((department) => [
  department.id,
  organizationNodes.filter((node) => node.parentId === department.id).sort((a, b) => a.displayOrder - b.displayOrder),
]));

type ViewBox = { x: number; y: number; width: number; height: number };

function getTeamPosition(team: OrganizationNode, index: number) {
  const parent = organizationNodes.find((node) => node.id === team.parentId);
  return { x: parent?.position?.x ?? 0, y: (parent?.position?.y ?? 0) + 132 + index * (TEAM_HEIGHT + TEAM_GAP) };
}

function wrapLabel(label: string, lineLimit = 28) {
  const words = label.split(/\s+/);
  const lines: string[] = [];
  let line = "";
  for (const word of words) {
    const candidate = line ? `${line} ${word}` : word;
    if (candidate.length > lineLimit && line) {
      lines.push(line);
      line = word;
    } else line = candidate;
  }
  if (line) lines.push(line);
  return lines;
}

function getVisibleNodes(expandedDepartments: Set<string>) {
  return organizationNodes.filter((node) => {
    if (!node.isPublished) return false;
    if (node.nodeType === "team") return expandedDepartments.has(node.parentId ?? "");
    return true;
  });
}

function getNodePosition(node: OrganizationNode, visibleNodes: OrganizationNode[]) {
  if (node.nodeType !== "team") return node.position ?? { x: 0, y: 0 };
  const siblings = visibleNodes.filter((candidate) => candidate.parentId === node.parentId).sort((a, b) => a.displayOrder - b.displayOrder);
  return getTeamPosition(node, siblings.findIndex((candidate) => candidate.id === node.id));
}

function getDiagramHeight(expandedDepartments: Set<string>) {
  const visibleTeams = DEPARTMENTS.flatMap((department) => expandedDepartments.has(department.id) ? TEAMS_BY_DEPARTMENT.get(department.id) ?? [] : []);
  if (!visibleTeams.length) return VISIBLE_HEIGHT;
  return Math.max(VISIBLE_HEIGHT, ...visibleTeams.map((team) => getTeamPosition(team, (TEAMS_BY_DEPARTMENT.get(team.parentId ?? "") ?? []).findIndex((candidate) => candidate.id === team.id)).y + TEAM_HEIGHT + 45));
}

function MobileOrganizationNode({ node, childrenByParent, expanded, onToggle, onOpenProfile }: {
  node: OrganizationNode;
  childrenByParent: Map<string, OrganizationNode[]>;
  expanded: Set<string>;
  onToggle: (id: string) => void;
  onOpenProfile: (person: Personnel, element: HTMLElement) => void;
}) {
  const children = childrenByParent.get(node.id) ?? [];
  const people = node.personnelIds.map((id) => personnel.find((person) => person.id === id)).filter((person): person is Personnel => Boolean(person));
  const isOpen = expanded.has(node.id);
  const expandable = node.isCollapsible || children.length > 0;
  const label = node.nodeType === "team" ? "Tổ chuyên môn" : node.nodeType === "department" ? "Phòng ban" : node.nodeType === "branch" ? "Chi nhánh" : "";

  return <li className={`organization-mobile-item type-${node.nodeType}`}>
    <div className="organization-mobile-node">
      {expandable ? <button className="organization-mobile-toggle" type="button" aria-expanded={isOpen} onClick={() => onToggle(node.id)}>
        <span><small>{label}</small><strong>{node.nameVi}</strong>{node.nameEn && <em>{node.nameEn}</em>}</span>
        <span className="organization-mobile-chevron" aria-hidden="true">{isOpen ? "−" : "+"}</span>
      </button> : <div className="organization-mobile-label"><small>{label}</small><strong>{node.nameVi}</strong>{node.nameEn && <em>{node.nameEn}</em>}</div>}
      {people.map((person) => <button key={person.id} className="organization-mobile-profile" type="button" onClick={(event) => onOpenProfile(person, event.currentTarget)}>
        Hồ sơ: {person.fullName} <span aria-hidden="true">↗</span>
      </button>)}
    </div>
    {isOpen && children.length > 0 && <ul>{children.map((child) => <MobileOrganizationNode key={child.id} node={child} childrenByParent={childrenByParent} expanded={expanded} onToggle={onToggle} onOpenProfile={onOpenProfile} />)}</ul>}
  </li>;
}

function SvgNode({ node, position, people, expanded, onToggle, onOpenProfile }: {
  node: OrganizationNode;
  position: { x: number; y: number };
  people: Personnel[];
  expanded: boolean;
  onToggle: (id: string) => void;
  onOpenProfile: (person: Personnel, element: SVGElement) => void;
}) {
  const lines = wrapLabel(node.nameVi, node.nodeType === "team" ? 31 : 28);
  const height = node.nodeType === "department" ? DEPARTMENT_HEIGHT : node.nodeType === "team" ? TEAM_HEIGHT : NODE_HEIGHT;
  const person = people[0];
  const clickable = node.isCollapsible || Boolean(person);
  const labelCenterY = position.y + height / 2 - (person ? 8 : 0) - ((lines.length - 1) * 8);
  const handleClick = (element: SVGElement) => {
    if (person) onOpenProfile(person, element);
    else if (node.isCollapsible) onToggle(node.id);
  };
  return <g className={`organization-svg-node type-${node.nodeType}`}>
    <g
      className={`organization-svg-node-main${clickable ? " is-clickable" : ""}`}
      role={clickable ? "button" : "group"}
      tabIndex={clickable ? 0 : undefined}
      aria-label={`${node.nameVi}${person ? `, mở hồ sơ ${person.fullName}` : node.isCollapsible ? `, ${expanded ? "thu gọn" : "mở rộng"} các tổ chuyên môn` : ""}`}
      aria-expanded={node.isCollapsible ? expanded : undefined}
      onClick={(event) => handleClick(event.currentTarget)}
      onKeyDown={clickable ? (event) => { if (event.key === "Enter" || event.key === " ") { event.preventDefault(); handleClick(event.currentTarget); } } : undefined}
    >
      <rect x={position.x} y={position.y} width={NODE_WIDTH} height={height} rx="8" />
      {lines.map((line, index) => <text className="organization-svg-label" key={`${line}-${index}`} x={position.x + NODE_WIDTH / 2} y={labelCenterY + index * 18} textAnchor="middle">{line}</text>)}
      {person && <text className="organization-svg-person" x={position.x + NODE_WIDTH / 2} y={position.y + height - 12} textAnchor="middle">{person.fullName}</text>}
      {node.nodeType === "branch" && <text className="organization-svg-team-tag" x={position.x + NODE_WIDTH / 2} y={position.y + height - 12} textAnchor="middle">ĐƠN VỊ TRỰC THUỘC</text>}
    </g>
    {node.isCollapsible && <g
      className="organization-svg-expander"
      role="button"
      tabIndex={0}
      aria-label={`${expanded ? "Thu gọn" : "Mở rộng"} ${node.nameVi}`}
      aria-expanded={expanded}
      onClick={(event) => { event.stopPropagation(); onToggle(node.id); }}
      onKeyDown={(event) => { if (event.key === "Enter" || event.key === " ") { event.preventDefault(); event.stopPropagation(); onToggle(node.id); } }}
    >
      <circle cx={position.x + NODE_WIDTH - 17} cy={position.y + 18} r="12" />
      <text x={position.x + NODE_WIDTH - 17} y={position.y + 23} textAnchor="middle">{expanded ? "−" : "+"}</text>
    </g>}
  </g>;
}

export function OrganizationChart() {
  const [expandedDepartments, setExpandedDepartments] = useState<Set<string>>(() => new Set());
  const [expandedMobileNodes, setExpandedMobileNodes] = useState<Set<string>>(() => new Set(["board", "director"]));
  const [selectedPerson, setSelectedPerson] = useState<Personnel | null>(null);
  const [viewBox, setViewBox] = useState<ViewBox>({ x: 0, y: 0, width: SVG_WIDTH, height: VISIBLE_HEIGHT });
  const [isFullscreen, setIsFullscreen] = useState(false);
  const shellRef = useRef<HTMLDivElement>(null);
  const svgRef = useRef<SVGSVGElement>(null);
  const returnFocusRef = useRef<HTMLElement | SVGElement | null>(null);
  const panRef = useRef<{ pointerId: number; x: number; y: number } | null>(null);
  const diagramHeight = getDiagramHeight(expandedDepartments);
  const visibleNodes = useMemo(() => getVisibleNodes(expandedDepartments), [expandedDepartments]);
  const childrenByParent = useMemo(() => {
    const map = new Map<string, OrganizationNode[]>();
    for (const node of organizationNodes.filter((item) => item.isPublished)) {
      if (!node.parentId) continue;
      map.set(node.parentId, [...(map.get(node.parentId) ?? []), node]);
    }
    for (const children of map.values()) children.sort((left, right) => left.displayOrder - right.displayOrder);
    return map;
  }, []);

  useEffect(() => {
    const handleFullscreen = () => setIsFullscreen(document.fullscreenElement === shellRef.current);
    document.addEventListener("fullscreenchange", handleFullscreen);
    return () => document.removeEventListener("fullscreenchange", handleFullscreen);
  }, []);

  function toggleDepartment(id: string) {
    const next = new Set(expandedDepartments);
    if (next.has(id)) next.delete(id);
    else next.add(id);
    setExpandedDepartments(next);
    setViewBox({ x: 0, y: 0, width: SVG_WIDTH, height: getDiagramHeight(next) });
  }

  function expandAllDepartments() {
    const next = new Set(DEPARTMENTS.map((node) => node.id));
    setExpandedDepartments(next);
    setExpandedMobileNodes(new Set(organizationNodes
      .filter((node) => node.isCollapsible || organizationNodes.some((child) => child.parentId === node.id))
      .map((node) => node.id)));
    setViewBox({ x: 0, y: 0, width: SVG_WIDTH, height: getDiagramHeight(next) });
  }

  function collapseAllDepartments() {
    const next = new Set<string>();
    setExpandedDepartments(next);
    setExpandedMobileNodes(new Set());
    setViewBox({ x: 0, y: 0, width: SVG_WIDTH, height: getDiagramHeight(next) });
  }

  function toggleMobileNode(id: string) {
    setExpandedMobileNodes((current) => {
      const next = new Set(current);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  function openProfile(person: Personnel, element: HTMLElement | SVGElement) {
    returnFocusRef.current = element;
    setSelectedPerson(person);
  }

  function adjustZoom(factor: number) {
    setViewBox((current) => {
      const width = Math.min(SVG_WIDTH, Math.max(520, current.width * factor));
      const height = Math.min(diagramHeight, Math.max(260, current.height * factor));
      const centerX = current.x + current.width / 2;
      const centerY = current.y + current.height / 2;
      return { x: Math.max(0, Math.min(SVG_WIDTH - width, centerX - width / 2)), y: Math.max(0, Math.min(diagramHeight - height, centerY - height / 2)), width, height };
    });
  }

  function fitView() {
    setViewBox({ x: 0, y: 0, width: SVG_WIDTH, height: diagramHeight });
  }

  function handlePanStart(event: PointerEvent<SVGSVGElement>) {
    const target = event.target as SVGElement;
    if (event.target !== event.currentTarget && !target.classList.contains("organization-chart-background")) return;
    panRef.current = { pointerId: event.pointerId, x: event.clientX, y: event.clientY };
    event.currentTarget.setPointerCapture(event.pointerId);
  }

  function handlePanMove(event: PointerEvent<SVGSVGElement>) {
    if (!panRef.current || panRef.current.pointerId !== event.pointerId || !svgRef.current) return;
    const previous = panRef.current;
    const rect = svgRef.current.getBoundingClientRect();
    const dx = (event.clientX - previous.x) * (viewBox.width / rect.width);
    const dy = (event.clientY - previous.y) * (viewBox.height / rect.height);
    panRef.current = { ...previous, x: event.clientX, y: event.clientY };
    setViewBox((current) => ({
      ...current,
      x: Math.max(0, Math.min(SVG_WIDTH - current.width, current.x - dx)),
      y: Math.max(0, Math.min(diagramHeight - current.height, current.y - dy)),
    }));
  }

  function handlePanEnd() { panRef.current = null; }

  async function toggleFullscreen() {
    if (!shellRef.current) return;
    if (document.fullscreenElement) await document.exitFullscreen();
    else await shellRef.current.requestFullscreen();
  }

  const nodePositions = new Map(visibleNodes.map((node) => [node.id, getNodePosition(node, visibleNodes)]));
  const managementParents = [...new Set(visibleNodes.map((node) => node.parentId).filter((id): id is string => Boolean(id)))];
  const roots = organizationNodes.filter((node) => node.isPublished && node.id === "board");
  const advisoryNode = organizationNodes.find((node) => node.id === "advisory");

  return <div className="organization-chart-section">
    <div className="organization-chart-intro">
      <p>Cơ cấu tổ chức của Phú Mỹ được xây dựng theo mô hình quản lý phân cấp, kết hợp giữa công tác điều hành, quản lý chuyên môn và phối hợp giữa các bộ phận nhằm đảm bảo hiệu quả trong quá trình triển khai dự án.</p>
    </div>
    <div className="org-chart-shell" ref={shellRef}>
      <div className="org-chart-toolbar" role="toolbar" aria-label="Công cụ sơ đồ tổ chức">
        <div className="org-chart-tools-desktop">
          <button type="button" onClick={() => adjustZoom(0.82)} aria-label="Thu nhỏ">−</button>
          <button type="button" onClick={() => adjustZoom(1.22)} aria-label="Phóng to">+</button>
          <button type="button" onClick={fitView}>Vừa khung hình</button>
          <button type="button" onClick={fitView}>Đặt lại</button>
        </div>
        <div className="org-chart-tools-all">
          <button type="button" onClick={expandAllDepartments}>Mở rộng phòng ban</button>
          <button type="button" onClick={collapseAllDepartments}>Thu gọn phòng ban</button>
          <button type="button" onClick={toggleFullscreen} aria-pressed={isFullscreen}>{isFullscreen ? "Thoát toàn màn hình" : "Toàn màn hình"}</button>
        </div>
      </div>

      <div className="organization-chart-canvas">
        <svg
          ref={svgRef}
          className="organization-chart-svg"
          viewBox={`${viewBox.x} ${viewBox.y} ${viewBox.width} ${viewBox.height}`}
          role="group"
          aria-label="Sơ đồ tổ chức tương tác"
          onPointerDown={handlePanStart}
          onPointerMove={handlePanMove}
          onPointerUp={handlePanEnd}
          onPointerCancel={handlePanEnd}
        >
          <title id="organization-chart-svg-title">Sơ đồ tổ chức Công ty CP Xây dựng DV-TM Phú Mỹ</title>
          <desc id="organization-chart-svg-description">Sơ đồ phân cấp từ Hội đồng quản trị, Giám đốc, các Phó Giám đốc, phòng ban và tổ chuyên môn. Đường nét đứt biểu thị quan hệ phối hợp hoặc cố vấn.</desc>
          <defs>
            <marker id="org-coordination-arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse"><path d="M 0 0 L 10 5 L 0 10" fill="none" stroke="currentColor" strokeWidth="1.6" /></marker>
          </defs>
          <rect className="organization-chart-background" x="0" y="0" width={SVG_WIDTH} height={diagramHeight} />
          <g className="organization-chart-connectors" aria-hidden="true">
            {managementParents.map((parentId) => {
              const parent = visibleNodes.find((node) => node.id === parentId);
              const parentPosition = parent && nodePositions.get(parent.id);
              const children = visibleNodes.filter((node) => node.parentId === parentId).sort((a, b) => a.displayOrder - b.displayOrder);
              if (!parent || !parentPosition || !children.length) return null;
              const parentHeight = parent.nodeType === "department" ? DEPARTMENT_HEIGHT : parent.nodeType === "team" ? TEAM_HEIGHT : NODE_HEIGHT;
              const centers = children.map((child) => (nodePositions.get(child.id)?.x ?? 0) + NODE_WIDTH / 2);
              const busY = children.length === 1 ? null : Math.min(...children.map((child) => nodePositions.get(child.id)?.y ?? 0)) - 24;
              return <g key={parentId}>
                {children.length === 1 ? (() => {
                  const childPosition = nodePositions.get(children[0].id)!;
                  const parentCenter = parentPosition.x + NODE_WIDTH / 2;
                  const childCenter = childPosition.x + NODE_WIDTH / 2;
                  if (Math.abs(parentCenter - childCenter) < 1) return <path d={`M ${parentCenter} ${parentPosition.y + parentHeight} V ${childPosition.y}`} />;
                  const midY = Math.round((parentPosition.y + parentHeight + childPosition.y) / 2);
                  return <path d={`M ${parentCenter} ${parentPosition.y + parentHeight} V ${midY} H ${childCenter} V ${childPosition.y}`} />;
                })() : <>
                  <path d={`M ${parentPosition.x + NODE_WIDTH / 2} ${parentPosition.y + parentHeight} V ${busY} H ${Math.min(...centers)} M ${Math.min(...centers)} ${busY} H ${Math.max(...centers)}`} />
                  {children.map((child) => {
                    const childPosition = nodePositions.get(child.id)!;
                    const childCenter = childPosition.x + NODE_WIDTH / 2;
                    return <path key={child.id} d={`M ${childCenter} ${busY} V ${childPosition.y}`} />;
                  })}
                </>}
              </g>;
            })}
            {organizationRelationships.map((relationship) => {
              const source = visibleNodes.find((node) => node.id === relationship.sourceId);
              const target = visibleNodes.find((node) => node.id === relationship.targetId);
              const sourcePosition = source && nodePositions.get(source.id);
              const targetPosition = target && nodePositions.get(target.id);
              if (!source || !target || !sourcePosition || !targetPosition) return null;
              if (relationship.relationshipType === "advisory") {
                const sourceY = sourcePosition.y + NODE_HEIGHT / 2;
                const sourceX = sourcePosition.x + NODE_WIDTH;
                const targetX = targetPosition.x;
                return <g key={relationship.id} className="organization-chart-special-link advisory-link" aria-label={relationship.label}>
                  <path d={`M ${sourceX} ${sourceY} H ${targetX}`} />
                  <text x={(sourceX + targetX) / 2} y={sourceY - 10} textAnchor="middle">{relationship.label}</text>
                </g>;
              }
              const y = sourcePosition.y + NODE_HEIGHT / 2;
              const x1 = sourcePosition.x + NODE_WIDTH;
              const x2 = targetPosition.x;
              return <g key={relationship.id} className="organization-chart-special-link coordination-link" aria-label={relationship.label}>
                <path d={`M ${x1} ${y} H ${x2}`} markerStart="url(#org-coordination-arrow)" markerEnd="url(#org-coordination-arrow)" />
                <text x={(x1 + x2) / 2} y={y - 9} textAnchor="middle">{relationship.label}</text>
              </g>;
            })}
          </g>
          <g className="organization-chart-nodes">
            {visibleNodes.map((node) => {
              const position = nodePositions.get(node.id)!;
              const people = node.personnelIds.map((id) => personnel.find((person) => person.id === id)).filter((person): person is Personnel => Boolean(person));
              return <SvgNode key={node.id} node={node} position={position} people={people} expanded={expandedDepartments.has(node.id)} onToggle={toggleDepartment} onOpenProfile={openProfile} />;
            })}
          </g>
        </svg>
      </div>
      <div className="organization-chart-legend" aria-label="Chú giải sơ đồ">
        <span><i className="legend-line" aria-hidden="true" />Đường liền: Quan hệ quản lý</span>
        <span><i className="legend-line is-dashed" aria-hidden="true" />Đường nét đứt: Quan hệ phối hợp, cố vấn</span>
        <span className="organization-chart-help">Chọn phòng ban để xem các tổ chuyên môn. Kéo nền sơ đồ để di chuyển.</span>
      </div>

      <div className="organization-mobile-tree" aria-label="Cơ cấu tổ chức dạng cây">
        <ul>{roots.map((node) => <MobileOrganizationNode key={node.id} node={node} childrenByParent={childrenByParent} expanded={expandedMobileNodes} onToggle={toggleMobileNode} onOpenProfile={openProfile} />)}</ul>
        {advisoryNode && <div className="organization-mobile-advisory"><span>Quan hệ cố vấn, phối hợp với Giám đốc</span><strong>{advisoryNode.nameVi}</strong></div>}
        <div className="organization-chart-legend" aria-label="Chú giải sơ đồ">
          <span><i className="legend-line" aria-hidden="true" />Quan hệ quản lý</span>
          <span><i className="legend-line is-dashed" aria-hidden="true" />Quan hệ phối hợp, cố vấn</span>
        </div>
      </div>
    </div>
    <PersonnelProfileDialog person={selectedPerson} onClose={() => setSelectedPerson(null)} returnFocusRef={returnFocusRef} />
  </div>;
}
