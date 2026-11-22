import { RuleConfigCondition, RuleConfigSeverity, TargetCaseType } from '@commitlint/types'

export default {
  extends: ['@commitlint/config-conventional'],
  parserPreset: {
    parserOpts: {
      headerCorrespondence: ['type', 'breaking', 'scope', 'issue', 'subject'],
      //                type BC               (scope)              (issue)        : subject
      //                ^^^^ ^^               ^^^^^^               ^^^^^^^        : ^^^^^^^
      headerPattern: /^(\w*)(!?)(?:\((?!#)([\w$.\-* ]*)\))?(?:\((#[\w$.\-* ]*)\))?: (.*)$/,
    },
  },
  plugins: [
    {
      rules: {
        'issue-format': ({ issue }) => {
          if (!issue) return [true] // issue optional
          return issue.startsWith('#')
            ? [true]
            : [false, 'Issue must start with "#" (e.g. #123 or #ABC-45)']
        },
      },
    },
  ],
  prompt: {
    questions: {
      body: {
        description: 'Provide a longer description of the change',
      },
      breaking: {
        description: 'Describe the breaking changes',
      },
      breakingBody: {
        description:
          'A BREAKING CHANGE commit requires a body. Please enter a longer description of the commit itself',
      },
      isBreaking: {
        description: 'Are there any breaking changes?',
      },
      isIssueAffected: {
        description: 'Does this change affect any open issues?',
      },
      issueCode: {
        description: 'Issue code (e.g. #1234 or #JIRA-567)',
      },
      issues: {
        description: 'Add issue references (e.g. "fix #123", "re #123".)',
      },
      issuesBody: {
        description:
          'If issues are closed, the commit requires a body. Please enter a longer description of the commit itself',
      },
      scope: {
        description: 'What is the scope of this change (e.g. component or file name)',
      },
      subject: {
        description: 'Write a short, imperative tense description of the change',
      },
      type: {
        description: "Select the type of change that you're committing",
        enum: {
          build: {
            description:
              'Changes that affect the build system or external dependencies (example scopes: gulp, broccoli, npm)',
            emoji: '🛠',
            title: 'Builds',
          },
          chore: {
            description: "Other changes that don't modify src or test files",
            emoji: '♻️',
            title: 'Chores',
          },
          ci: {
            description:
              'Changes to our CI configuration files and scripts (example scopes: Travis, Circle, BrowserStack, SauceLabs)',
            emoji: '⚙️',
            title: 'Continuous Integrations',
          },
          docs: {
            description: 'Documentation only changes',
            emoji: '📚',
            title: 'Documentation',
          },
          feat: {
            description: 'A new feature',
            emoji: '✨',
            title: 'Features',
          },
          fix: {
            description: 'A bug fix',
            emoji: '🐛',
            title: 'Bug Fixes',
          },
          perf: {
            description: 'A code change that improves performance',
            emoji: '🚀',
            title: 'Performance Improvements',
          },
          refactor: {
            description: 'A code change that neither fixes a bug nor adds a feature',
            emoji: '📦',
            title: 'Code Refactoring',
          },
          revert: {
            description: 'Reverts a previous commit',
            emoji: '🗑',
            title: 'Reverts',
          },
          style: {
            description:
              'Changes that do not affect the meaning of the code (white-space, formatting, missing semi-colons, etc)',
            emoji: '💎',
            title: 'Styles',
          },
          test: {
            description: 'Adding missing tests or correcting existing tests',
            emoji: '🚨',
            title: 'Tests',
          },
        },
      },
    },
  },
  rules: {
    'body-leading-blank': [RuleConfigSeverity.Warning, 'always'] as const,
    'body-max-line-length': [RuleConfigSeverity.Error, 'always', 100] as const,
    'footer-leading-blank': [RuleConfigSeverity.Warning, 'always'] as const,
    'footer-max-line-length': [RuleConfigSeverity.Error, 'always', 100] as const,
    'header-max-length': [RuleConfigSeverity.Error, 'always', 150] as const,
    'header-min-length': [RuleConfigSeverity.Error, 'always', 5] as const,
    'header-trim': [RuleConfigSeverity.Error, 'always'] as const,
    'issue-format': [RuleConfigSeverity.Error, 'always'] as const,
    'subject-case': [
      RuleConfigSeverity.Error,
      'never',
      ['sentence-case', 'start-case', 'pascal-case', 'upper-case'],
    ] as [RuleConfigSeverity, RuleConfigCondition, TargetCaseType[]],
    'subject-empty': [RuleConfigSeverity.Error, 'never'] as const,
    'subject-full-stop': [RuleConfigSeverity.Error, 'never', '.'] as const,
    'type-case': [RuleConfigSeverity.Error, 'always', 'lower-case'] as const,
    'type-empty': [RuleConfigSeverity.Error, 'never'] as const,
    'type-enum': [
      RuleConfigSeverity.Error,
      'always',
      [
        'build',
        'feat',
        'fix',
        'docs',
        'style',
        'refactor',
        'perf',
        'test',
        'chore',
        'revert',
        'ci',
      ],
    ] as [RuleConfigSeverity, RuleConfigCondition, string[]],
  },
}
