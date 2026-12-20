import{j as e,r as o,Y as h}from"./iframe-DXvAtda5.js";import{s as y,M as S}from"./api-E7RbS8SX.js";import{c as L}from"./SearchResult-9_p0riMC.js";import{S as s}from"./SearchResultList-NakNJdUy.js";import{S as q}from"./SearchContext-DJGvkg2a.js";import{L as f}from"./ListItemText-ByFjVAR7.js";import{H as x}from"./DefaultResultListItem-BzZQcWou.js";import{C as j}from"./icons-DSkG_fPX.js";import{w as P,c as C}from"./appWrappers-DJFl8kP8.js";import{L as w}from"./ListItem-B6wj7y7m.js";import{L as A}from"./ListItemIcon-CfZJKbgB.js";import{c as _}from"./Plugin-Codn4xWi.js";import{S as R}from"./Grid-C91OTGur.js";import{L as W}from"./Link-CVXmweTr.js";import"./preload-helper-PPVm8Dsz.js";import"./useAnalytics-CGlkznGd.js";import"./useAsync-DnuayBv9.js";import"./useMountedState-BUGUC0sn.js";import"./lodash-Ds0cQHE3.js";import"./useElementFilter-ClLB1rx-.js";import"./componentData-BKKRN_ZO.js";import"./List-Do5FOnMl.js";import"./ListContext-RaZA6zKo.js";import"./translation-DQVYD4s7.js";import"./EmptyState-CYf6CLNd.js";import"./makeStyles-CySbGGyK.js";import"./Progress-9f325QQ8.js";import"./LinearProgress-By-Quc33.js";import"./Box-CcibeTVJ.js";import"./styled-B61rYsDH.js";import"./ResponseErrorPanel-BKzPG6e2.js";import"./ErrorPanel-ezAyHCyb.js";import"./WarningPanel-75PS-7HL.js";import"./ExpandMore-Ci3EdEOR.js";import"./AccordionDetails-CcZBDLMp.js";import"./index-B9sM2jn7.js";import"./Collapse-CZQBfJ1p.js";import"./MarkdownContent-B_O3WEa9.js";import"./CopyTextButton-Zz0FX3kI.js";import"./useCopyToClipboard-m1i7QUb9.js";import"./Tooltip-Dwfg9vJi.js";import"./useObjectRef-wHoPpimG.js";import"./useOverlayTriggerState-C5fuY462.js";import"./utils-Bga1-uOR.js";import"./filterDOMProps-DzeXo6cy.js";import"./openLink-Da7g8WYq.js";import"./number-DcfOZPCE.js";import"./I18nProvider-B8bvFX8m.js";import"./useFocusRing-BGrHBbr3.js";import"./useControlledState-CIId-_T-.js";import"./useTooltipTriggerState-BaOF8nXi.js";import"./animation-sOgxvxwc.js";import"./useHover-qlqx_1DC.js";import"./ButtonIcon-DwwYI9Zc.js";import"./Button-X6elNmXA.js";import"./Label-BSRKOKld.js";import"./Hidden-DhrdMs0X.js";import"./useLabel-heqvPofe.js";import"./useLabels-Dzaf_Ys2.js";import"./useButton-DseO0ZLt.js";import"./usePress-BEZxqAJw.js";import"./textSelection-BZHo5VIM.js";import"./getMetaValue-D1gcLit6.js";import"./index-fjc1K7Qq.js";import"./Divider-BaLvsP75.js";import"./CodeSnippet-DZ5MpYit.js";import"./useApp-wlKBKes5.js";import"./index-C3tlpsOn.js";import"./WebStorage-Bdfn4AZ6.js";import"./isSymbol-KAsRF8ee.js";import"./isObject--vsEa_js.js";import"./toString-sUMc-blK.js";import"./useObservable-tuPYqdr0.js";import"./useIsomorphicLayoutEffect-B9rq2s3H.js";import"./BUIProvider-B6pljkMO.js";import"./useRouteRef-D2mMUfK1.js";import"./index-CO3KnoaW.js";const v=C({id:"storybook.search.results.list.route"}),N=new S({results:[{type:"techdocs",document:{location:"search/search-result1",title:"Search Result 1",text:"Some text from the search result 1"}},{type:"custom",document:{location:"search/search-result2",title:"Search Result 2",text:"Some text from the search result 2"}}]}),st={title:"Plugins/Search/SearchResultList",component:s,decorators:[t=>P(e.jsx(h,{apis:[[y,N]],children:e.jsx(R,{container:!0,direction:"row",children:e.jsx(R,{item:!0,xs:12,children:e.jsx(t,{})})})}),{mountedRoutes:{"/":v}})],tags:["!manifest"]},n=()=>e.jsx(q,{children:e.jsx(s,{})}),a=()=>{const[t]=o.useState({types:["techdocs"]});return e.jsx(s,{query:t})},c=()=>{const[t]=o.useState({types:["techdocs"]});return e.jsx(h,{apis:[[y,{query:()=>new Promise(()=>{})}]],children:e.jsx(s,{query:t})})},u=()=>{const[t]=o.useState({types:["techdocs"]});return e.jsx(h,{apis:[[y,{query:()=>new Promise(()=>{throw new Error})}]],children:e.jsx(s,{query:t})})},m=()=>{const[t]=o.useState({types:["techdocs"]});return e.jsx(h,{apis:[[y,new S]],children:e.jsx(s,{query:t})})},p=()=>{const[t]=o.useState({types:["techdocs"]});return e.jsx(h,{apis:[[y,new S]],children:e.jsx(s,{query:t,noResultsComponent:e.jsx(f,{primary:"No results were found"})})})},D=t=>{const{icon:i,result:r}=t;return e.jsx(W,{to:r.location,children:e.jsxs(w,{alignItems:"flex-start",divider:!0,children:[i&&e.jsx(A,{children:i}),e.jsx(f,{primary:r.title,primaryTypographyProps:{variant:"h6"},secondary:r.text})]})})},l=()=>{const[t]=o.useState({types:["custom"]});return e.jsx(s,{query:t,renderResultItem:({type:i,document:r,highlight:g,rank:I})=>i==="custom"?e.jsx(D,{icon:e.jsx(j,{}),result:r,highlight:g,rank:I},r.location):e.jsx(x,{result:r},r.location)})},d=()=>{const[t]=o.useState({types:["techdocs"]}),r=_({id:"plugin"}).provide(L({name:"DefaultResultListItem",component:async()=>x}));return e.jsx(s,{query:t,children:e.jsx(r,{})})};n.__docgenInfo={description:"",methods:[],displayName:"Default"};a.__docgenInfo={description:"",methods:[],displayName:"WithQuery"};c.__docgenInfo={description:"",methods:[],displayName:"Loading"};u.__docgenInfo={description:"",methods:[],displayName:"WithError"};m.__docgenInfo={description:"",methods:[],displayName:"WithDefaultNoResultsComponent"};p.__docgenInfo={description:"",methods:[],displayName:"WithCustomNoResultsComponent"};l.__docgenInfo={description:"",methods:[],displayName:"WithCustomResultItem"};d.__docgenInfo={description:"",methods:[],displayName:"WithResultItemExtensions"};n.parameters={...n.parameters,docs:{...n.parameters?.docs,source:{originalSource:`() => {
  return <SearchContextProvider>
      <SearchResultList />
    </SearchContextProvider>;
}`,...n.parameters?.docs?.source}}};a.parameters={...a.parameters,docs:{...a.parameters?.docs,source:{originalSource:`() => {
  const [query] = useState<Partial<SearchQuery>>({
    types: ['techdocs']
  });
  return <SearchResultList query={query} />;
}`,...a.parameters?.docs?.source}}};c.parameters={...c.parameters,docs:{...c.parameters?.docs,source:{originalSource:`() => {
  const [query] = useState<Partial<SearchQuery>>({
    types: ['techdocs']
  });
  return <TestApiProvider apis={[[searchApiRef, {
    query: () => new Promise<SearchResultSet>(() => {})
  }]]}>
      <SearchResultList query={query} />
    </TestApiProvider>;
}`,...c.parameters?.docs?.source}}};u.parameters={...u.parameters,docs:{...u.parameters?.docs,source:{originalSource:`() => {
  const [query] = useState<Partial<SearchQuery>>({
    types: ['techdocs']
  });
  return <TestApiProvider apis={[[searchApiRef, {
    query: () => new Promise<SearchResultSet>(() => {
      throw new Error();
    })
  }]]}>
      <SearchResultList query={query} />
    </TestApiProvider>;
}`,...u.parameters?.docs?.source}}};m.parameters={...m.parameters,docs:{...m.parameters?.docs,source:{originalSource:`() => {
  const [query] = useState<Partial<SearchQuery>>({
    types: ['techdocs']
  });
  return <TestApiProvider apis={[[searchApiRef, new MockSearchApi()]]}>
      <SearchResultList query={query} />
    </TestApiProvider>;
}`,...m.parameters?.docs?.source}}};p.parameters={...p.parameters,docs:{...p.parameters?.docs,source:{originalSource:`() => {
  const [query] = useState<Partial<SearchQuery>>({
    types: ['techdocs']
  });
  return <TestApiProvider apis={[[searchApiRef, new MockSearchApi()]]}>
      <SearchResultList query={query} noResultsComponent={<ListItemText primary="No results were found" />} />
    </TestApiProvider>;
}`,...p.parameters?.docs?.source}}};l.parameters={...l.parameters,docs:{...l.parameters?.docs,source:{originalSource:`() => {
  const [query] = useState<Partial<SearchQuery>>({
    types: ['custom']
  });
  return <SearchResultList query={query} renderResultItem={({
    type,
    document,
    highlight,
    rank
  }) => {
    switch (type) {
      case 'custom':
        return <CustomResultListItem key={document.location} icon={<CatalogIcon />} result={document} highlight={highlight} rank={rank} />;
      default:
        return <DefaultResultListItem key={document.location} result={document} />;
    }
  }} />;
}`,...l.parameters?.docs?.source}}};d.parameters={...d.parameters,docs:{...d.parameters?.docs,source:{originalSource:`() => {
  const [query] = useState<Partial<SearchQuery>>({
    types: ['techdocs']
  });
  const plugin = createPlugin({
    id: 'plugin'
  });
  const DefaultSearchResultListItem = plugin.provide(createSearchResultListItemExtension({
    name: 'DefaultResultListItem',
    component: async () => DefaultResultListItem
  }));
  return <SearchResultList query={query}>
      <DefaultSearchResultListItem />
    </SearchResultList>;
}`,...d.parameters?.docs?.source}}};const ot=["Default","WithQuery","Loading","WithError","WithDefaultNoResultsComponent","WithCustomNoResultsComponent","WithCustomResultItem","WithResultItemExtensions"];export{n as Default,c as Loading,p as WithCustomNoResultsComponent,l as WithCustomResultItem,m as WithDefaultNoResultsComponent,u as WithError,a as WithQuery,d as WithResultItemExtensions,ot as __namedExportsOrder,st as default};
