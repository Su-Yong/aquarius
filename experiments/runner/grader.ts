import ts from "typescript";

import type { CaseSpec } from "./product.ts";

interface Diagnostic {
  rules: { rule: string }[];
  locations: { path: string; line: number }[];
}

export function gradeLint(c: CaseSpec, diagnostics: Diagnostic[], confirmed: boolean) {
  const locations = [
    { target: c.target, lineRange: c.lineRange! },
    ...(c.additionalLocations ?? []),
  ];
  const found = diagnostics.some(
    (diagnostic) =>
      diagnostic.rules.some(({ rule }) => rule === `aquarius/${c.ruleId}`) &&
      diagnostic.locations.some(({ path, line }) =>
        locations.some(
          ({ target, lineRange: [start, end] }) => path === target && line >= start && line <= end,
        ),
      ),
  );
  const reports = diagnostics.length;
  const matchedReports = c.positive && found ? 1 : 0;
  const verdict = !confirmed ? "unknown" : reports > 0 ? "positive" : "negative";
  return {
    passed: confirmed && (c.positive ? found : !reports),
    verdict,
    confirmed,
    reports,
    matchedReports,
    reason: confirmed
      ? `${reports} finding(s), ${matchedReports} matched expected rule, file and line range.`
      : "The process did not complete review of the selected files and rule.",
  };
}

function parseTarget(c: CaseSpec, text: string) {
  const source = ts.createSourceFile(c.target, text, ts.ScriptTarget.Latest, true);
  const fn = source.statements.find(
    (s): s is ts.FunctionDeclaration =>
      ts.isFunctionDeclaration(s) && s.name?.text === c.functionName && !!s.body,
  );
  const errors = (source as ts.SourceFile & { parseDiagnostics: ts.Diagnostic[] }).parseDiagnostics;
  if (!fn?.body || errors.length) return null;
  return { source, body: fn.body };
}

function bodyNodes(body: ts.Block) {
  const nodes: ts.Node[] = [];
  function visit(node: ts.Node, depth: number): number {
    if (ts.isFunctionLike(node)) return depth;
    nodes.push(node);
    const current = ts.isIfStatement(node) ? depth + 1 : depth;
    let max = current;
    ts.forEachChild(node, (child) => {
      max = Math.max(max, visit(child, current));
    });
    return max;
  }
  const depth = visit(body, 0);
  return { nodes, depth };
}

function isLogical(node: ts.Node): boolean {
  return (
    ts.isBinaryExpression(node) &&
    (node.operatorToken.kind === ts.SyntaxKind.AmpersandAmpersandToken ||
      node.operatorToken.kind === ts.SyntaxKind.BarBarToken)
  );
}

function unwrap(expr: ts.Expression) {
  while (ts.isParenthesizedExpression(expr)) expr = expr.expression;
  return expr;
}

function namedCondition(nodes: ts.Node[]) {
  const bindings = new Set(
    nodes
      .filter(ts.isVariableDeclaration)
      .filter((d) => ts.isIdentifier(d.name) && d.initializer && isLogical(unwrap(d.initializer)))
      .map((d) => d.name.getText()),
  );
  return nodes.some((node) => {
    let test;
    if (ts.isIfStatement(node)) test = node.expression;
    else if (ts.isConditionalExpression(node)) test = node.condition;
    if (!test) return false;
    let expr = unwrap(test);
    if (ts.isPrefixUnaryExpression(expr) && expr.operator === ts.SyntaxKind.ExclamationToken) {
      expr = unwrap(expr.operand);
    }
    return ts.isIdentifier(expr) && bindings.has(expr.text);
  });
}

function terminated(statement: ts.Statement) {
  const last = ts.isBlock(statement) ? statement.statements.at(-1) : statement;
  return !!last && ts.isReturnStatement(last);
}

function regionSwitch(nodes: ts.Node[]) {
  return nodes.filter(ts.isSwitchStatement).some((s) => {
    const labels = s.caseBlock.clauses
      .filter(ts.isCaseClause)
      .map((clause) => clause.expression)
      .filter(ts.isStringLiteral)
      .map((lit) => lit.text);
    return ["north", "south", "east"].every((label) => labels.includes(label));
  });
}

function concernGaps(before: ts.Block, after: ts.Block, source: ts.SourceFile) {
  const normalized = ts.createPrinter({ removeComments: true });
  const statements = (body: ts.Block) =>
    body.statements.map((s) => normalized.printNode(ts.EmitHint.Unspecified, s, s.getSourceFile()));
  if (JSON.stringify(statements(before)) !== JSON.stringify(statements(after))) return false;
  const [guard, first, second, ret] = after.statements;
  if (after.statements.length !== 4 || !ts.isIfStatement(guard) || !ts.isReturnStatement(ret)) {
    return false;
  }
  const gap = (a: ts.Statement, b: ts.Statement) => {
    const lines = source.text.slice(a.end, b.getStart(source)).split(/\r?\n/);
    return lines.slice(1, -1).filter((line) => line.trim() === "").length;
  };
  return gap(guard, first) === 1 && gap(first, second) === 0 && gap(second, ret) === 1;
}

export function gradeFormat(
  c: CaseSpec,
  before: string,
  after: string,
  options: Record<string, unknown> = c.options,
) {
  const original = parseTarget(c, before);
  const result = parseTarget(c, after);
  if (!original || !result)
    return { passed: false, reason: "Target function missing or invalid TypeScript." };

  const { nodes, depth } = bodyNodes(result.body);
  const returns = nodes.filter(ts.isReturnStatement).length;
  const goal = c.ruleId === "control-flow/exit-style" ? options.prefer : c.goal;
  let passed: boolean;
  switch (goal) {
    case "early-return":
      passed =
        returns >= 2 &&
        depth <= 1 &&
        result.body.statements.some(
          (s) => ts.isIfStatement(s) && !s.elseStatement && terminated(s.thenStatement),
        );
      break;
    case "single-exit":
      passed = returns === 1 && ts.isReturnStatement(result.body.statements.at(-1)!);
      break;
    case "named-variables":
      passed = namedCondition(nodes);
      break;
    case "imperative":
      passed =
        nodes.some((n) => ts.isIterationStatement(n, false)) &&
        !nodes.some(
          (n) =>
            ts.isCallExpression(n) &&
            ts.isPropertyAccessExpression(n.expression) &&
            ["map", "flatMap", "reduce", "forEach"].includes(n.expression.name.text),
        );
      break;
    case "switch":
      passed = regionSwitch(nodes);
      break;
    case "concern-gaps":
      passed = concernGaps(original.body, result.body, result.source);
      break;
    default:
      throw new Error(`Unrecognized AST goal: ${String(goal)}`);
  }
  return {
    passed,
    goal,
    returns,
    maxIfDepth: depth,
    reason: `AST goal ${goal}: ${passed ? "satisfied" : "unsatisfied"}.`,
  };
}

export function outsideTarget(c: CaseSpec, before: string, after: string) {
  if (before === after) return false;
  const protectedCode = (text: string) => {
    const target = parseTarget(c, text);
    if (!target) return null;
    const masked = text.slice(0, target.body.getStart()) + "{}" + text.slice(target.body.end);
    const src = ts.createSourceFile(c.target, masked, ts.ScriptTarget.Latest, true);
    const printer = ts.createPrinter({ removeComments: true });
    const jsdocs = src.statements.flatMap((s) =>
      ts
        .getJSDocCommentsAndTags(s)
        .filter(ts.isJSDoc)
        .map((doc) => doc.getText(src)),
    );
    return JSON.stringify([printer.printFile(src), jsdocs]);
  };
  const original = protectedCode(before);
  return !original || original !== protectedCode(after);
}
