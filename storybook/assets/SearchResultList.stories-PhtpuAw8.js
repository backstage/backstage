import{j as e,r as o,X as h}from"./iframe-Dp8v_Dt_.js";import{s as y,M as S}from"./api-BNUeYpES.js";import{c as L}from"./SearchResult-CbQxCP4o.js";import{S as s}from"./SearchResultList-D41N1XwR.js";import{S as q}from"./SearchContext-AubfBD78.js";import{L as f}from"./ListItemText-BkP0mG0J.js";import{H as x}from"./DefaultResultListItem-B5xq028D.js";import{C as j}from"./icons-DkjVMAnV.js";import{w as P,c as C}from"./appWrappers-wKXBCE-B.js";import{L as w}from"./ListItem-D4Ct_-TD.js";import{L as A}from"./ListItemIcon-3CA9pfTP.js";import{c as _}from"./Plugin-CXZQ1kKD.js";import{S as R}from"./Grid-CAjlLqvr.js";import{L as W}from"./Link-bQWgthyj.js";import"./preload-helper-PPVm8Dsz.js";import"./useAnalytics-BjCEFBxc.js";import"./useAsync-CiM3hwvq.js";import"./useMountedState-DZSlr5qA.js";import"./lodash-DIFgYVFN.js";import"./useElementFilter-CNvLWFq3.js";import"./componentData-48RXj9em.js";import"./List-CGsnBXVO.js";import"./ListContext-CmrBQSJq.js";import"./translation-CwLhKxFY.js";import"./EmptyState-GiQKOvmm.js";import"./makeStyles-CXuZlD6m.js";import"./Progress-wR0ZPBHS.js";import"./LinearProgress-BsD0fhW8.js";import"./Box-BZ4lie7I.js";import"./styled-BwLwkkbm.js";import"./ResponseErrorPanel-BKqnpyLi.js";import"./ErrorPanel-DyTtBpDT.js";import"./WarningPanel-Cu0mRvb3.js";import"./ExpandMore-DDbC977L.js";import"./AccordionDetails-pTX63HaQ.js";import"./index-B9sM2jn7.js";import"./Collapse-CgGqpuLX.js";import"./MarkdownContent-yJVrTq8L.js";import"./CopyTextButton-BG4FADiW.js";import"./useCopyToClipboard-B5mY_y3i.js";import"./Tooltip-CWxpeleD.js";import"./useObjectRef-BMdFgWXI.js";import"./useOverlayTriggerState-Bqdu-v16.js";import"./utils-D1dem5_e.js";import"./useFocusRing-CNs5ucQU.js";import"./number-D_dCMQp5.js";import"./I18nProvider-sGzTRj-X.js";import"./useControlledState-C1VxP1c0.js";import"./useTooltipTriggerState-C7UUoxzP.js";import"./animation-CHDfCjtg.js";import"./useHover-BdZPAHzo.js";import"./ButtonIcon-Bhf-wEaK.js";import"./Button-DTKtDuH7.js";import"./Label-CnFis3UY.js";import"./Hidden-9zpKJfme.js";import"./useLabel-DofGnKws.js";import"./useLabels-D08yq33g.js";import"./useButton-BT9GlH7M.js";import"./usePress-CkXKMP1b.js";import"./textSelection-CIHvGMR4.js";import"./getMetaValue-Bp2OJ99Z.js";import"./index-9569GYu0.js";import"./Divider-7Wg5L8V2.js";import"./CodeSnippet-DCfA8Ang.js";import"./useApp-DQPGeL76.js";import"./index-DAgBdbrS.js";import"./WebStorage-Dii5Bov1.js";import"./isSymbol-DYihM2bc.js";import"./isObject--vsEa_js.js";import"./toString-jlmj72dF.js";import"./useObservable-xdSvApbi.js";import"./useIsomorphicLayoutEffect-DllhtSni.js";import"./BUIProvider-DnhFwrGv.js";import"./useRouteRef-NA2MeeQO.js";import"./index-Dn4ovwjN.js";const v=C({id:"storybook.search.results.list.route"}),N=new S({results:[{type:"techdocs",document:{location:"search/search-result1",title:"Search Result 1",text:"Some text from the search result 1"}},{type:"custom",document:{location:"search/search-result2",title:"Search Result 2",text:"Some text from the search result 2"}}]}),tt={title:"Plugins/Search/SearchResultList",component:s,decorators:[t=>P(e.jsx(h,{apis:[[y,N]],children:e.jsx(R,{container:!0,direction:"row",children:e.jsx(R,{item:!0,xs:12,children:e.jsx(t,{})})})}),{mountedRoutes:{"/":v}})],tags:["!manifest"]},n=()=>e.jsx(q,{children:e.jsx(s,{})}),a=()=>{const[t]=o.useState({types:["techdocs"]});return e.jsx(s,{query:t})},c=()=>{const[t]=o.useState({types:["techdocs"]});return e.jsx(h,{apis:[[y,{query:()=>new Promise(()=>{})}]],children:e.jsx(s,{query:t})})},u=()=>{const[t]=o.useState({types:["techdocs"]});return e.jsx(h,{apis:[[y,{query:()=>new Promise(()=>{throw new Error})}]],children:e.jsx(s,{query:t})})},m=()=>{const[t]=o.useState({types:["techdocs"]});return e.jsx(h,{apis:[[y,new S]],children:e.jsx(s,{query:t})})},p=()=>{const[t]=o.useState({types:["techdocs"]});return e.jsx(h,{apis:[[y,new S]],children:e.jsx(s,{query:t,noResultsComponent:e.jsx(f,{primary:"No results were found"})})})},D=t=>{const{icon:i,result:r}=t;return e.jsx(W,{to:r.location,children:e.jsxs(w,{alignItems:"flex-start",divider:!0,children:[i&&e.jsx(A,{children:i}),e.jsx(f,{primary:r.title,primaryTypographyProps:{variant:"h6"},secondary:r.text})]})})},l=()=>{const[t]=o.useState({types:["custom"]});return e.jsx(s,{query:t,renderResultItem:({type:i,document:r,highlight:g,rank:I})=>i==="custom"?e.jsx(D,{icon:e.jsx(j,{}),result:r,highlight:g,rank:I},r.location):e.jsx(x,{result:r},r.location)})},d=()=>{const[t]=o.useState({types:["techdocs"]}),r=_({id:"plugin"}).provide(L({name:"DefaultResultListItem",component:async()=>x}));return e.jsx(s,{query:t,children:e.jsx(r,{})})};n.__docgenInfo={description:"",methods:[],displayName:"Default"};a.__docgenInfo={description:"",methods:[],displayName:"WithQuery"};c.__docgenInfo={description:"",methods:[],displayName:"Loading"};u.__docgenInfo={description:"",methods:[],displayName:"WithError"};m.__docgenInfo={description:"",methods:[],displayName:"WithDefaultNoResultsComponent"};p.__docgenInfo={description:"",methods:[],displayName:"WithCustomNoResultsComponent"};l.__docgenInfo={description:"",methods:[],displayName:"WithCustomResultItem"};d.__docgenInfo={description:"",methods:[],displayName:"WithResultItemExtensions"};n.parameters={...n.parameters,docs:{...n.parameters?.docs,source:{originalSource:`() => {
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
