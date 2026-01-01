/** @type {import('xo').FlatXoConfig} */
export default {
	name: 'default',
	prettier: true,
	languageOptions: {
		globals: {
			input: 'readonly',
			dv: 'readonly',
			app: 'readonly',
			moment: 'readonly',
		},
	},
	rules: {
		'unicorn/filename-case': 'warn',
		'unicorn/prefer-module': 'warn',
	},
};
