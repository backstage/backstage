import{j as e,r as o,Y as h}from"./iframe-CF0-AcsJ.js";import{s as y,M as S}from"./api-XgoTOfzF.js";import{c as L}from"./SearchResult-nG-Z-JD4.js";import{S as s}from"./SearchResultList-DjkvV_wC.js";import{S as q}from"./SearchContext-D57fmC1o.js";import{L as f}from"./ListItemText-C7alHFDZ.js";import{H as x}from"./DefaultResultListItem-CJbMSVH0.js";import{C as j}from"./icons-mcPwMofh.js";import{w as P,c as C}from"./appWrappers-Dv3TuI6U.js";import{L as w}from"./ListItem-6fIdGV13.js";import{L as A}from"./ListItemIcon-DqDl7xFu.js";import{c as _}from"./Plugin-Nbh_fwA8.js";import{S as R}from"./Grid-0al6eVYl.js";import{L as W}from"./Link-CnL7y5LB.js";import"./preload-helper-PPVm8Dsz.js";import"./useAnalytics-BXOm7C1D.js";import"./useAsync-tRy6dpkb.js";import"./useMountedState-CdsbrvaG.js";import"./lodash--8JkhlNf.js";import"./useElementFilter-C4DbYQtg.js";import"./componentData-zxwZrmeY.js";import"./List-B2w4UnVg.js";import"./ListContext-B9I49c45.js";import"./translation-DTPUXTFP.js";import"./EmptyState-CrkSh1zz.js";import"./makeStyles-BGlpbkx1.js";import"./Progress-dXJbXfDC.js";import"./LinearProgress-sBCzm0gJ.js";import"./Box-BgSOQ_Z8.js";import"./styled-DMis8aLC.js";import"./ResponseErrorPanel-C5jRYtRx.js";import"./ErrorPanel-s5j8qMok.js";import"./WarningPanel-Cl2F0WvW.js";import"./ExpandMore-CF_qFnGj.js";import"./AccordionDetails-DdiZ7RKj.js";import"./index-B9sM2jn7.js";import"./Collapse-CtSucsq0.js";import"./MarkdownContent-CY7LC-Qc.js";import"./CopyTextButton-CBMPp7-o.js";import"./useCopyToClipboard-8iBV2YzR.js";import"./Tooltip-zm4cMITr.js";import"./useObjectRef-ZjImbC00.js";import"./useOverlayTriggerState-DV9U9fnS.js";import"./utils-D4RJMG6x.js";import"./filterDOMProps-DsT7Nngk.js";import"./openLink-B85UO-Ar.js";import"./number-DfisxWep.js";import"./I18nProvider-CmJFJXK5.js";import"./useFocusRing-dmcimH-L.js";import"./useControlledState-CnBkzvGD.js";import"./useTooltipTriggerState-DoFVeSzS.js";import"./animation-B3dAYloo.js";import"./useHover-CXjPEJhp.js";import"./ButtonIcon-CYqvvRMz.js";import"./Button-DG-wkdPT.js";import"./Label-CHQuIh-q.js";import"./Hidden-BlahNl2H.js";import"./useLabel-C-VH0Da_.js";import"./useLabels-j2Tt06_b.js";import"./useButton-DobOT5jU.js";import"./usePress-B3oob9GW.js";import"./textSelection-BeOZBMs9.js";import"./getMetaValue-DDMPH0pv.js";import"./index-D9lW9pMt.js";import"./Divider-UYFx05Zj.js";import"./CodeSnippet-ToNcxpqi.js";import"./useApp-DPK3ZAEz.js";import"./index-4ruC6-1e.js";import"./WebStorage-B7vvBEYE.js";import"./isSymbol-DYihM2bc.js";import"./isObject--vsEa_js.js";import"./toString-jlmj72dF.js";import"./useObservable-B3CSz9MN.js";import"./useIsomorphicLayoutEffect-DTefOY-k.js";import"./BUIProvider-BKD0U2_R.js";import"./useRouteRef-CCQCxLD8.js";import"./index--PCeHsYN.js";const v=C({id:"storybook.search.results.list.route"}),N=new S({results:[{type:"techdocs",document:{location:"search/search-result1",title:"Search Result 1",text:"Some text from the search result 1"}},{type:"custom",document:{location:"search/search-result2",title:"Search Result 2",text:"Some text from the search result 2"}}]}),st={title:"Plugins/Search/SearchResultList",component:s,decorators:[t=>P(e.jsx(h,{apis:[[y,N]],children:e.jsx(R,{container:!0,direction:"row",children:e.jsx(R,{item:!0,xs:12,children:e.jsx(t,{})})})}),{mountedRoutes:{"/":v}})],tags:["!manifest"]},n=()=>e.jsx(q,{children:e.jsx(s,{})}),a=()=>{const[t]=o.useState({types:["techdocs"]});return e.jsx(s,{query:t})},c=()=>{const[t]=o.useState({types:["techdocs"]});return e.jsx(h,{apis:[[y,{query:()=>new Promise(()=>{})}]],children:e.jsx(s,{query:t})})},u=()=>{const[t]=o.useState({types:["techdocs"]});return e.jsx(h,{apis:[[y,{query:()=>new Promise(()=>{throw new Error})}]],children:e.jsx(s,{query:t})})},m=()=>{const[t]=o.useState({types:["techdocs"]});return e.jsx(h,{apis:[[y,new S]],children:e.jsx(s,{query:t})})},p=()=>{const[t]=o.useState({types:["techdocs"]});return e.jsx(h,{apis:[[y,new S]],children:e.jsx(s,{query:t,noResultsComponent:e.jsx(f,{primary:"No results were found"})})})},D=t=>{const{icon:i,result:r}=t;return e.jsx(W,{to:r.location,children:e.jsxs(w,{alignItems:"flex-start",divider:!0,children:[i&&e.jsx(A,{children:i}),e.jsx(f,{primary:r.title,primaryTypographyProps:{variant:"h6"},secondary:r.text})]})})},l=()=>{const[t]=o.useState({types:["custom"]});return e.jsx(s,{query:t,renderResultItem:({type:i,document:r,highlight:g,rank:I})=>i==="custom"?e.jsx(D,{icon:e.jsx(j,{}),result:r,highlight:g,rank:I},r.location):e.jsx(x,{result:r},r.location)})},d=()=>{const[t]=o.useState({types:["techdocs"]}),r=_({id:"plugin"}).provide(L({name:"DefaultResultListItem",component:async()=>x}));return e.jsx(s,{query:t,children:e.jsx(r,{})})};n.__docgenInfo={description:"",methods:[],displayName:"Default"};a.__docgenInfo={description:"",methods:[],displayName:"WithQuery"};c.__docgenInfo={description:"",methods:[],displayName:"Loading"};u.__docgenInfo={description:"",methods:[],displayName:"WithError"};m.__docgenInfo={description:"",methods:[],displayName:"WithDefaultNoResultsComponent"};p.__docgenInfo={description:"",methods:[],displayName:"WithCustomNoResultsComponent"};l.__docgenInfo={description:"",methods:[],displayName:"WithCustomResultItem"};d.__docgenInfo={description:"",methods:[],displayName:"WithResultItemExtensions"};n.parameters={...n.parameters,docs:{...n.parameters?.docs,source:{originalSource:`() => {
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
