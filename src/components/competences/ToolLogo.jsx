import {
  SiClaude,
  SiDocker,
  SiGithubactions,
  SiLangchain,
  SiN8N,
  SiNestjs,
  SiNextdotjs,
  SiOpenai,
  SiPostgresql,
  SiReact,
  SiVercel,
} from 'react-icons/si';
import mcpLogo from '../../assets/logos/modelcontextprotocol.svg';

const LOGOS = {
  'Next.js': [SiNextdotjs, '#111111'],
  React: [SiReact, '#149ECA'],
  NestJS: [SiNestjs, '#E0234E'],
  PostgreSQL: [SiPostgresql, '#4169E1'],
  n8n: [SiN8N, '#EA4B71'],
  Claude: [SiClaude, '#D97757'],
  LangChain: [SiLangchain, '#1C3C3C'],
  'OpenAI API': [SiOpenai, '#111111'],
  'GitHub Actions': [SiGithubactions, '#2088FF'],
  Docker: [SiDocker, '#2496ED'],
  Vercel: [SiVercel, '#111111'],
};

const ToolLogo = ({ name, size = 20 }) => {
  if (name === 'MCP') return <img src={mcpLogo} alt="" width={size} height={size} />;

  const [Icon, color] = LOGOS[name];
  return <Icon size={size} color={color} aria-hidden="true" />;
};

export default ToolLogo;
