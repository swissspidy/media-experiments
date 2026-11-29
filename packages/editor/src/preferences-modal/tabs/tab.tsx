// eslint-disable-next-line
import * as Ariakit from '@ariakit/react';

/**
 * WordPress dependencies
 */
import { forwardRef } from '@wordpress/element';

/**
 * Internal dependencies
 */
import type { TabProps } from './types';
import warning from '@wordpress/warning';
import { useTabsContext } from './context';
import type { WordPressComponentProps } from '../context';

export const Tab = forwardRef<
	HTMLButtonElement,
	Omit< WordPressComponentProps< TabProps, 'button', false >, 'id' >
>( function Tab(
	{ children, tabId, disabled, render, className, ...otherProps },
	ref
) {
	const context = useTabsContext();
	if ( ! context ) {
		warning( '`Tabs.Tab` must be wrapped in a `Tabs` component.' );
		return null;
	}
	const { store, instanceId } = context;
	const instancedTabId = `${ instanceId }-${ tabId }`;
	return (
		<Ariakit.Tab
			ref={ ref }
			className={ [ 'mexp-tabs__tab', className ]
				.filter( Boolean )
				.join( ' ' ) }
			store={ store }
			id={ instancedTabId }
			disabled={ disabled }
			render={ render }
			{ ...otherProps }
		>
			{ children }
		</Ariakit.Tab>
	);
} );
