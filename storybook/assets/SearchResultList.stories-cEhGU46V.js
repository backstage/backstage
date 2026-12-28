import{j as e,r as o,Y as h}from"./iframe-CRjrwID-.js";import{s as y,M as S}from"./api-D1cia3Ig.js";import{c as L}from"./SearchResult-bB_PyRgb.js";import{S as s}from"./SearchResultList-BJwq70ih.js";import{S as q}from"./SearchContext-BT3DcX6b.js";import{L as f}from"./ListItemText-CkfHmbXU.js";import{H as x}from"./DefaultResultListItem-CbG9CyUw.js";import{C as j}from"./icons-VJbcSI42.js";import{w as P,c as C}from"./appWrappers-DySnSRnW.js";import{L as w}from"./ListItem-B7Ne2lEC.js";import{L as A}from"./ListItemIcon-vyliAKp5.js";import{c as _}from"./Plugin-M_N6Cx61.js";import{S as R}from"./Grid-Dmk3TjEu.js";import{L as W}from"./Link-CBfEz2I7.js";import"./preload-helper-PPVm8Dsz.js";import"./useAnalytics-BwG52NMh.js";import"./useAsync-DkmWHLEt.js";import"./useMountedState-pbVqDaLp.js";import"./lodash-CvF2oDok.js";import"./useElementFilter-BtLlH5n4.js";import"./componentData-DZVqOMOc.js";import"./List-CCGJPhUc.js";import"./ListContext-BgW5enBU.js";import"./translation-CojNVntK.js";import"./EmptyState-BifPHOdo.js";import"./makeStyles-BFJc3IGj.js";import"./Progress-Cqq7os2K.js";import"./LinearProgress-CAXaC4sZ.js";import"./Box-9Fv7TauT.js";import"./styled-DvfUB9w5.js";import"./ResponseErrorPanel-JvmA8HSO.js";import"./ErrorPanel-Dz7JShCq.js";import"./WarningPanel-Dr4SYDOJ.js";import"./ExpandMore-CagL4f0U.js";import"./AccordionDetails-2pjUDwVs.js";import"./index-B9sM2jn7.js";import"./Collapse-xOmTeuIM.js";import"./MarkdownContent-CRRSnjvi.js";import"./CopyTextButton-yp-O_5JT.js";import"./useCopyToClipboard-Z2mNSYcz.js";import"./Tooltip-CdICTwb-.js";import"./useObjectRef-DbrC0llN.js";import"./useOverlayTriggerState-DAUsrPTD.js";import"./utils-DmQ-QJ-d.js";import"./filterDOMProps-CN8wdF8k.js";import"./openLink-C3dJP0L_.js";import"./number-avIWsyeU.js";import"./I18nProvider-BH6PJIns.js";import"./useFocusRing-NMPcwY3b.js";import"./useControlledState-DYeQ9Pdm.js";import"./useTooltipTriggerState-Cd12DUHo.js";import"./animation-DjhWjxb5.js";import"./useHover-CrD7AjFm.js";import"./ButtonIcon-DNv6Puo-.js";import"./Button-BIMGAQtv.js";import"./Label-B7Ys711R.js";import"./Hidden-6xcQ2Fas.js";import"./useLabel-Cilm6wZy.js";import"./useLabels-BTASKy6R.js";import"./useButton-D3eYqcq2.js";import"./usePress-B6xFr61S.js";import"./textSelection-D9Bt0O0c.js";import"./getMetaValue-BxwAhwpS.js";import"./index-CX9abcNl.js";import"./Divider-DhzrJKae.js";import"./CodeSnippet-CZO4sIE9.js";import"./useApp-ChqQsVVK.js";import"./index-C34_sPrG.js";import"./WebStorage-CsZGkLwP.js";import"./isSymbol-KAsRF8ee.js";import"./isObject--vsEa_js.js";import"./toString-sUMc-blK.js";import"./useObservable-D9WUwA7t.js";import"./useIsomorphicLayoutEffect-CLTpaMP_.js";import"./BUIProvider-GKGmxR_w.js";import"./useRouteRef-BXoharWI.js";import"./index-Ddt8zIMq.js";const v=C({id:"storybook.search.results.list.route"}),N=new S({results:[{type:"techdocs",document:{location:"search/search-result1",title:"Search Result 1",text:"Some text from the search result 1"}},{type:"custom",document:{location:"search/search-result2",title:"Search Result 2",text:"Some text from the search result 2"}}]}),st={title:"Plugins/Search/SearchResultList",component:s,decorators:[t=>P(e.jsx(h,{apis:[[y,N]],children:e.jsx(R,{container:!0,direction:"row",children:e.jsx(R,{item:!0,xs:12,children:e.jsx(t,{})})})}),{mountedRoutes:{"/":v}})],tags:["!manifest"]},n=()=>e.jsx(q,{children:e.jsx(s,{})}),a=()=>{const[t]=o.useState({types:["techdocs"]});return e.jsx(s,{query:t})},c=()=>{const[t]=o.useState({types:["techdocs"]});return e.jsx(h,{apis:[[y,{query:()=>new Promise(()=>{})}]],children:e.jsx(s,{query:t})})},u=()=>{const[t]=o.useState({types:["techdocs"]});return e.jsx(h,{apis:[[y,{query:()=>new Promise(()=>{throw new Error})}]],children:e.jsx(s,{query:t})})},m=()=>{const[t]=o.useState({types:["techdocs"]});return e.jsx(h,{apis:[[y,new S]],children:e.jsx(s,{query:t})})},p=()=>{const[t]=o.useState({types:["techdocs"]});return e.jsx(h,{apis:[[y,new S]],children:e.jsx(s,{query:t,noResultsComponent:e.jsx(f,{primary:"No results were found"})})})},D=t=>{const{icon:i,result:r}=t;return e.jsx(W,{to:r.location,children:e.jsxs(w,{alignItems:"flex-start",divider:!0,children:[i&&e.jsx(A,{children:i}),e.jsx(f,{primary:r.title,primaryTypographyProps:{variant:"h6"},secondary:r.text})]})})},l=()=>{const[t]=o.useState({types:["custom"]});return e.jsx(s,{query:t,renderResultItem:({type:i,document:r,highlight:g,rank:I})=>i==="custom"?e.jsx(D,{icon:e.jsx(j,{}),result:r,highlight:g,rank:I},r.location):e.jsx(x,{result:r},r.location)})},d=()=>{const[t]=o.useState({types:["techdocs"]}),r=_({id:"plugin"}).provide(L({name:"DefaultResultListItem",component:async()=>x}));return e.jsx(s,{query:t,children:e.jsx(r,{})})};n.__docgenInfo={description:"",methods:[],displayName:"Default"};a.__docgenInfo={description:"",methods:[],displayName:"WithQuery"};c.__docgenInfo={description:"",methods:[],displayName:"Loading"};u.__docgenInfo={description:"",methods:[],displayName:"WithError"};m.__docgenInfo={description:"",methods:[],displayName:"WithDefaultNoResultsComponent"};p.__docgenInfo={description:"",methods:[],displayName:"WithCustomNoResultsComponent"};l.__docgenInfo={description:"",methods:[],displayName:"WithCustomResultItem"};d.__docgenInfo={description:"",methods:[],displayName:"WithResultItemExtensions"};n.parameters={...n.parameters,docs:{...n.parameters?.docs,source:{originalSource:`() => {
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
