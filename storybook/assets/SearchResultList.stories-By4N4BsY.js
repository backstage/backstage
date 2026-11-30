import{j as e,r as o,X as h}from"./iframe-DIzYURGG.js";import{s as y,M as S}from"./api-B7K4JYaf.js";import{c as L}from"./SearchResult-Dcwq-MXE.js";import{S as s}from"./SearchResultList-enYOVvFA.js";import{S as q}from"./SearchContext-71gCS-zr.js";import{L as f}from"./ListItemText-CKyrCMq2.js";import{H as x}from"./DefaultResultListItem-3rCh3FuB.js";import{C as j}from"./icons-gPNgHXVZ.js";import{w as P,c as C}from"./appWrappers-BV8U_joI.js";import{L as w}from"./ListItem-5lStQ7xs.js";import{L as A}from"./ListItemIcon-VA_rJvcY.js";import{c as _}from"./Plugin-IZyF3aHR.js";import{S as R}from"./Grid-BwVJYRoQ.js";import{L as W}from"./Link-DqXWClhA.js";import"./preload-helper-PPVm8Dsz.js";import"./useAnalytics-RU_0cBLZ.js";import"./useAsync-BRiXsCBE.js";import"./useMountedState-dwi_6SIA.js";import"./lodash-CT00A4ZK.js";import"./useElementFilter-v1-MUBty.js";import"./componentData-CCxdLwvC.js";import"./List-Ch2re-IP.js";import"./ListContext-DYqVr-31.js";import"./translation-IiJut3KF.js";import"./EmptyState-Bwhp7ygr.js";import"./makeStyles-BiGiiSgg.js";import"./Progress-0gI8boSO.js";import"./LinearProgress-CDIMfnzM.js";import"./Box-Dd3D3vOV.js";import"./styled-0Z99DvJM.js";import"./ResponseErrorPanel-9soooVuH.js";import"./ErrorPanel-DGBjDwSo.js";import"./WarningPanel-cKD2mwPh.js";import"./ExpandMore-Cw-19uOg.js";import"./AccordionDetails-CzZfX4Pz.js";import"./index-B9sM2jn7.js";import"./Collapse-Ldt6Vikz.js";import"./MarkdownContent-WIFrtz_E.js";import"./CopyTextButton-BgEdrAUC.js";import"./useCopyToClipboard-O4gBHK2e.js";import"./Tooltip-BHM6Tfn6.js";import"./useObjectRef-FSePOMhg.js";import"./useOverlayTriggerState-CnFofK7I.js";import"./utils-FgNK-sm7.js";import"./useFocusRing-TBIsaLVv.js";import"./number-DUPvdnAc.js";import"./I18nProvider-qljaVBei.js";import"./useControlledState-CV0D2RHG.js";import"./useTooltipTriggerState-v6SagDyi.js";import"./animation-1Eru09Ur.js";import"./useHover-D7PZX99R.js";import"./ButtonIcon-CfB9Gsdc.js";import"./Button-DrjIzIEp.js";import"./Label-Ctqo5m3A.js";import"./Hidden-GK-Rjt_t.js";import"./useLabel-DdQ5fd5f.js";import"./useLabels-QXAi95_M.js";import"./useButton-BWF_qycm.js";import"./usePress-CRR8KUrm.js";import"./textSelection-E3H70AVl.js";import"./getMetaValue-Bwz7Cfv8.js";import"./index-Sc6YPwut.js";import"./Divider-DNmu3dZ6.js";import"./CodeSnippet-9zmuiD81.js";import"./useApp-RRidHd7x.js";import"./index-CZvxqxY-.js";import"./WebStorage-DdQ28wJS.js";import"./isSymbol-DYihM2bc.js";import"./isObject--vsEa_js.js";import"./toString-jlmj72dF.js";import"./useObservable-Cn3TnrVz.js";import"./useIsomorphicLayoutEffect-DEpgEiiN.js";import"./BUIProvider-bcdAyDkx.js";import"./useRouteRef-BADnAxYE.js";import"./index-SHrBS6G2.js";const v=C({id:"storybook.search.results.list.route"}),N=new S({results:[{type:"techdocs",document:{location:"search/search-result1",title:"Search Result 1",text:"Some text from the search result 1"}},{type:"custom",document:{location:"search/search-result2",title:"Search Result 2",text:"Some text from the search result 2"}}]}),tt={title:"Plugins/Search/SearchResultList",component:s,decorators:[t=>P(e.jsx(h,{apis:[[y,N]],children:e.jsx(R,{container:!0,direction:"row",children:e.jsx(R,{item:!0,xs:12,children:e.jsx(t,{})})})}),{mountedRoutes:{"/":v}})],tags:["!manifest"]},n=()=>e.jsx(q,{children:e.jsx(s,{})}),a=()=>{const[t]=o.useState({types:["techdocs"]});return e.jsx(s,{query:t})},c=()=>{const[t]=o.useState({types:["techdocs"]});return e.jsx(h,{apis:[[y,{query:()=>new Promise(()=>{})}]],children:e.jsx(s,{query:t})})},u=()=>{const[t]=o.useState({types:["techdocs"]});return e.jsx(h,{apis:[[y,{query:()=>new Promise(()=>{throw new Error})}]],children:e.jsx(s,{query:t})})},m=()=>{const[t]=o.useState({types:["techdocs"]});return e.jsx(h,{apis:[[y,new S]],children:e.jsx(s,{query:t})})},p=()=>{const[t]=o.useState({types:["techdocs"]});return e.jsx(h,{apis:[[y,new S]],children:e.jsx(s,{query:t,noResultsComponent:e.jsx(f,{primary:"No results were found"})})})},D=t=>{const{icon:i,result:r}=t;return e.jsx(W,{to:r.location,children:e.jsxs(w,{alignItems:"flex-start",divider:!0,children:[i&&e.jsx(A,{children:i}),e.jsx(f,{primary:r.title,primaryTypographyProps:{variant:"h6"},secondary:r.text})]})})},l=()=>{const[t]=o.useState({types:["custom"]});return e.jsx(s,{query:t,renderResultItem:({type:i,document:r,highlight:g,rank:I})=>i==="custom"?e.jsx(D,{icon:e.jsx(j,{}),result:r,highlight:g,rank:I},r.location):e.jsx(x,{result:r},r.location)})},d=()=>{const[t]=o.useState({types:["techdocs"]}),r=_({id:"plugin"}).provide(L({name:"DefaultResultListItem",component:async()=>x}));return e.jsx(s,{query:t,children:e.jsx(r,{})})};n.__docgenInfo={description:"",methods:[],displayName:"Default"};a.__docgenInfo={description:"",methods:[],displayName:"WithQuery"};c.__docgenInfo={description:"",methods:[],displayName:"Loading"};u.__docgenInfo={description:"",methods:[],displayName:"WithError"};m.__docgenInfo={description:"",methods:[],displayName:"WithDefaultNoResultsComponent"};p.__docgenInfo={description:"",methods:[],displayName:"WithCustomNoResultsComponent"};l.__docgenInfo={description:"",methods:[],displayName:"WithCustomResultItem"};d.__docgenInfo={description:"",methods:[],displayName:"WithResultItemExtensions"};n.parameters={...n.parameters,docs:{...n.parameters?.docs,source:{originalSource:`() => {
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
