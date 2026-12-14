import{j as e,r as o,X as h}from"./iframe-DrKxG0dR.js";import{s as y,M as S}from"./api-DDwQCPeL.js";import{c as L}from"./SearchResult-CVKBfwCv.js";import{S as s}from"./SearchResultList-DiHg1cev.js";import{S as q}from"./SearchContext-D1f_5fhv.js";import{L as f}from"./ListItemText-DIVfwSMG.js";import{H as x}from"./DefaultResultListItem-EeWAKit_.js";import{C as j}from"./icons-CiTBrTRX.js";import{w as P,c as C}from"./appWrappers-CCp8pJqS.js";import{L as w}from"./ListItem-CRUpv0TW.js";import{L as A}from"./ListItemIcon-UgnyCrQq.js";import{c as _}from"./Plugin-C4HHjZhD.js";import{S as R}from"./Grid-DsVkw9lL.js";import{L as W}from"./Link-BzCmGl14.js";import"./preload-helper-PPVm8Dsz.js";import"./useAnalytics-5HekYuAO.js";import"./useAsync-BzAGKAAU.js";import"./useMountedState-CaWlJeoE.js";import"./lodash-B1Cz28a2.js";import"./useElementFilter-BHD6gOFz.js";import"./componentData-DkV5tUSV.js";import"./List-DZfd2Fqr.js";import"./ListContext-FBiAvLq8.js";import"./translation-CbLS0ty_.js";import"./EmptyState-B0h18Zle.js";import"./makeStyles-DhuPBfE9.js";import"./Progress-DNn_O9_9.js";import"./LinearProgress-C6x_RkKh.js";import"./Box-CnkKIuW9.js";import"./styled-Cf-KLB6_.js";import"./ResponseErrorPanel-C0te_XmN.js";import"./ErrorPanel-rCKnKyob.js";import"./WarningPanel-Bb4XY-SB.js";import"./ExpandMore-CPrulD8Q.js";import"./AccordionDetails-SuWzBydr.js";import"./index-B9sM2jn7.js";import"./Collapse-BhFf-hTn.js";import"./MarkdownContent-DNa9iYI2.js";import"./CopyTextButton-CM2JmQb7.js";import"./useCopyToClipboard-BjVc5fX9.js";import"./Tooltip-DVoZGZL4.js";import"./useObjectRef-BNJU1xb9.js";import"./useOverlayTriggerState-B1eRoG9l.js";import"./utils-BUwAp83u.js";import"./useFocusRing-C3NXMVZ4.js";import"./number-C8SvZ_4j.js";import"./I18nProvider-CdJl1RNs.js";import"./useControlledState-Dgwihqcq.js";import"./useTooltipTriggerState-mnpHL3xD.js";import"./animation-BztxHqu0.js";import"./useHover-CX-PYKQV.js";import"./ButtonIcon-3ROm8CN_.js";import"./Button-B0vw6L6Y.js";import"./Label-BxqZ_ZKL.js";import"./Hidden-B4gYX-5R.js";import"./useLabel-CBMsOdfj.js";import"./useLabels-Ct9DPrzm.js";import"./useButton-BxyQuR6G.js";import"./usePress-G_f-yGs3.js";import"./textSelection-YDVKlEcY.js";import"./getMetaValue-DdY_cRuP.js";import"./index-BCk-FOZk.js";import"./Divider-B7RWAGx-.js";import"./CodeSnippet-CiQDSl0t.js";import"./useApp-feNaD8Rw.js";import"./index-DDI0tmA0.js";import"./WebStorage-DPcS49UR.js";import"./isSymbol-DYihM2bc.js";import"./isObject--vsEa_js.js";import"./toString-jlmj72dF.js";import"./useObservable-BjCnwu4F.js";import"./useIsomorphicLayoutEffect-j26NfYjz.js";import"./BUIProvider-DO3kE9CM.js";import"./useRouteRef-32fYEiUI.js";import"./index-0hbZtHfD.js";const v=C({id:"storybook.search.results.list.route"}),N=new S({results:[{type:"techdocs",document:{location:"search/search-result1",title:"Search Result 1",text:"Some text from the search result 1"}},{type:"custom",document:{location:"search/search-result2",title:"Search Result 2",text:"Some text from the search result 2"}}]}),tt={title:"Plugins/Search/SearchResultList",component:s,decorators:[t=>P(e.jsx(h,{apis:[[y,N]],children:e.jsx(R,{container:!0,direction:"row",children:e.jsx(R,{item:!0,xs:12,children:e.jsx(t,{})})})}),{mountedRoutes:{"/":v}})],tags:["!manifest"]},n=()=>e.jsx(q,{children:e.jsx(s,{})}),a=()=>{const[t]=o.useState({types:["techdocs"]});return e.jsx(s,{query:t})},c=()=>{const[t]=o.useState({types:["techdocs"]});return e.jsx(h,{apis:[[y,{query:()=>new Promise(()=>{})}]],children:e.jsx(s,{query:t})})},u=()=>{const[t]=o.useState({types:["techdocs"]});return e.jsx(h,{apis:[[y,{query:()=>new Promise(()=>{throw new Error})}]],children:e.jsx(s,{query:t})})},m=()=>{const[t]=o.useState({types:["techdocs"]});return e.jsx(h,{apis:[[y,new S]],children:e.jsx(s,{query:t})})},p=()=>{const[t]=o.useState({types:["techdocs"]});return e.jsx(h,{apis:[[y,new S]],children:e.jsx(s,{query:t,noResultsComponent:e.jsx(f,{primary:"No results were found"})})})},D=t=>{const{icon:i,result:r}=t;return e.jsx(W,{to:r.location,children:e.jsxs(w,{alignItems:"flex-start",divider:!0,children:[i&&e.jsx(A,{children:i}),e.jsx(f,{primary:r.title,primaryTypographyProps:{variant:"h6"},secondary:r.text})]})})},l=()=>{const[t]=o.useState({types:["custom"]});return e.jsx(s,{query:t,renderResultItem:({type:i,document:r,highlight:g,rank:I})=>i==="custom"?e.jsx(D,{icon:e.jsx(j,{}),result:r,highlight:g,rank:I},r.location):e.jsx(x,{result:r},r.location)})},d=()=>{const[t]=o.useState({types:["techdocs"]}),r=_({id:"plugin"}).provide(L({name:"DefaultResultListItem",component:async()=>x}));return e.jsx(s,{query:t,children:e.jsx(r,{})})};n.__docgenInfo={description:"",methods:[],displayName:"Default"};a.__docgenInfo={description:"",methods:[],displayName:"WithQuery"};c.__docgenInfo={description:"",methods:[],displayName:"Loading"};u.__docgenInfo={description:"",methods:[],displayName:"WithError"};m.__docgenInfo={description:"",methods:[],displayName:"WithDefaultNoResultsComponent"};p.__docgenInfo={description:"",methods:[],displayName:"WithCustomNoResultsComponent"};l.__docgenInfo={description:"",methods:[],displayName:"WithCustomResultItem"};d.__docgenInfo={description:"",methods:[],displayName:"WithResultItemExtensions"};n.parameters={...n.parameters,docs:{...n.parameters?.docs,source:{originalSource:`() => {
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
}`,...d.parameters?.docs?.source}}};const rt=["Default","WithQuery","Loading","WithError","WithDefaultNoResultsComponent","WithCustomNoResultsComponent","WithCustomResultItem","WithResultItemExtensions"];export{n as Default,c as Loading,p as WithCustomNoResultsComponent,l as WithCustomResultItem,m as WithDefaultNoResultsComponent,u as WithError,a as WithQuery,d as WithResultItemExtensions,rt as __namedExportsOrder,tt as default};
