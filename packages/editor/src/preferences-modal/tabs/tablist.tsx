// eslint-disable-next-line
import * as Ariakit from '@ariakit/react';

/**
 * WordPress dependencies
 */
import warning from '@wordpress/warning';
import { forwardRef } from '@wordpress/element';

/**
 * Internal dependencies
 */
import type { TabListProps } from './types';
import { useTabsContext } from './context';
import type { WordPressComponentProps } from '../context';

export const TabList = forwardRef<
	HTMLDivElement,
	WordPressComponentProps< TabListProps, 'div', false >
>( function TabList( { children, className, ...otherProps }, ref ) {
	const context = useTabsContext();
	if ( ! context ) {
		warning( '`Tabs.TabList` must be wrapped in a `Tabs` component.' );
		return null;
	}
	const { store } = context;
	return (
		<Ariakit.TabList
			ref={ ref }
			store={ store }
			className={ [ 'mexp-tabs__tablist', className ]
				.filter( Boolean )
				.join( ' ' ) }
			{ ...otherProps }
		>
			{ children }
		</Ariakit.TabList>
	);
} );
