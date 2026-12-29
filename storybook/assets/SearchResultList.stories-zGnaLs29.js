import{j as e,r as o,Z as h}from"./iframe-BlM7CLkO.js";import{s as y,M as S}from"./api-B6d1Agqd.js";import{c as L}from"./SearchResult-DKHd9Aac.js";import{S as s}from"./SearchResultList-DvT215kW.js";import{S as q}from"./SearchContext-BkIhgCdO.js";import{L as f}from"./ListItemText-CxoFaTk5.js";import{H as x}from"./DefaultResultListItem-CEusoYq-.js";import{C as j}from"./icons-CAopUuev.js";import{w as P,c as C}from"./appWrappers-BzCL2-EI.js";import{L as w}from"./ListItem-BIFvhVCV.js";import{L as A}from"./ListItemIcon-DdsGppu9.js";import{c as _}from"./Plugin-DloiN_3v.js";import{S as R}from"./Grid-gxShcyVu.js";import{L as W}from"./Link-b_qdczur.js";import"./preload-helper-PPVm8Dsz.js";import"./useAnalytics-Co7qd1Jt.js";import"./useAsync-CbSjxYTh.js";import"./useMountedState-KJlKOzhO.js";import"./lodash-CsEjIxXX.js";import"./useElementFilter-BLmt5HFp.js";import"./componentData-wkVXsVYz.js";import"./List-Cv9b5IFz.js";import"./ListContext-3xG2E3mn.js";import"./translation-CQpTjLVg.js";import"./EmptyState-3gpOuMw_.js";import"./makeStyles-aNteA64Z.js";import"./Progress-C3gPDwx9.js";import"./LinearProgress-D5HPg66F.js";import"./Box-BcDK0AQc.js";import"./styled-fNdlg4Pr.js";import"./ResponseErrorPanel-DT3TruJT.js";import"./ErrorPanel-DQbaDD39.js";import"./WarningPanel-BYNbUHLH.js";import"./ExpandMore-D9qZ-8DG.js";import"./AccordionDetails-BU9LVd_j.js";import"./index-B9sM2jn7.js";import"./Collapse-D698L-QJ.js";import"./MarkdownContent--pAhKl-H.js";import"./CopyTextButton-Ag4hMIg6.js";import"./useCopyToClipboard-BtDSCXU7.js";import"./Tooltip-CwYpaTOP.js";import"./useObjectRef-BMvc92QP.js";import"./useOverlayTriggerState-B6sPuOvO.js";import"./utils-DHEiC6Yn.js";import"./filterDOMProps-B-YFMZb8.js";import"./openLink-Dq5Cq5iB.js";import"./number-B4kw7ocd.js";import"./I18nProvider-iNZ8Pw_I.js";import"./useFocusRing-CNlkCidc.js";import"./useControlledState-jPc9rnMy.js";import"./useTooltipTriggerState-C-b_CBIO.js";import"./animation-CBWG-fdc.js";import"./useHover-BwqHJ5XO.js";import"./ButtonIcon-DDji1txt.js";import"./Button-Dv0bgW5D.js";import"./Label-D7q7qmGT.js";import"./Hidden-CU2OIGYY.js";import"./useLabel-B__aqb2k.js";import"./useLabels-D0JVfXcn.js";import"./useButton-CWzEnuvk.js";import"./usePress-7sQkh8Cu.js";import"./textSelection-BsZlXkOW.js";import"./getMetaValue-DlCq8zHr.js";import"./index-8GNOmm5-.js";import"./Divider-CcfIR_6Z.js";import"./CodeSnippet-NIT71hh_.js";import"./useApp-DHRBq41d.js";import"./index-CAGuPtvf.js";import"./WebStorage-CFJVAILO.js";import"./isSymbol-KAsRF8ee.js";import"./isObject--vsEa_js.js";import"./toString-sUMc-blK.js";import"./useObservable-DqSM9E2x.js";import"./useIsomorphicLayoutEffect-CYgLstfb.js";import"./BUIProvider-Cytnwey5.js";import"./useRouteRef-XLqacd1O.js";import"./index-BY5YzNxM.js";const v=C({id:"storybook.search.results.list.route"}),N=new S({results:[{type:"techdocs",document:{location:"search/search-result1",title:"Search Result 1",text:"Some text from the search result 1"}},{type:"custom",document:{location:"search/search-result2",title:"Search Result 2",text:"Some text from the search result 2"}}]}),st={title:"Plugins/Search/SearchResultList",component:s,decorators:[t=>P(e.jsx(h,{apis:[[y,N]],children:e.jsx(R,{container:!0,direction:"row",children:e.jsx(R,{item:!0,xs:12,children:e.jsx(t,{})})})}),{mountedRoutes:{"/":v}})],tags:["!manifest"]},n=()=>e.jsx(q,{children:e.jsx(s,{})}),a=()=>{const[t]=o.useState({types:["techdocs"]});return e.jsx(s,{query:t})},c=()=>{const[t]=o.useState({types:["techdocs"]});return e.jsx(h,{apis:[[y,{query:()=>new Promise(()=>{})}]],children:e.jsx(s,{query:t})})},u=()=>{const[t]=o.useState({types:["techdocs"]});return e.jsx(h,{apis:[[y,{query:()=>new Promise(()=>{throw new Error})}]],children:e.jsx(s,{query:t})})},m=()=>{const[t]=o.useState({types:["techdocs"]});return e.jsx(h,{apis:[[y,new S]],children:e.jsx(s,{query:t})})},p=()=>{const[t]=o.useState({types:["techdocs"]});return e.jsx(h,{apis:[[y,new S]],children:e.jsx(s,{query:t,noResultsComponent:e.jsx(f,{primary:"No results were found"})})})},D=t=>{const{icon:i,result:r}=t;return e.jsx(W,{to:r.location,children:e.jsxs(w,{alignItems:"flex-start",divider:!0,children:[i&&e.jsx(A,{children:i}),e.jsx(f,{primary:r.title,primaryTypographyProps:{variant:"h6"},secondary:r.text})]})})},l=()=>{const[t]=o.useState({types:["custom"]});return e.jsx(s,{query:t,renderResultItem:({type:i,document:r,highlight:g,rank:I})=>i==="custom"?e.jsx(D,{icon:e.jsx(j,{}),result:r,highlight:g,rank:I},r.location):e.jsx(x,{result:r},r.location)})},d=()=>{const[t]=o.useState({types:["techdocs"]}),r=_({id:"plugin"}).provide(L({name:"DefaultResultListItem",component:async()=>x}));return e.jsx(s,{query:t,children:e.jsx(r,{})})};n.__docgenInfo={description:"",methods:[],displayName:"Default"};a.__docgenInfo={description:"",methods:[],displayName:"WithQuery"};c.__docgenInfo={description:"",methods:[],displayName:"Loading"};u.__docgenInfo={description:"",methods:[],displayName:"WithError"};m.__docgenInfo={description:"",methods:[],displayName:"WithDefaultNoResultsComponent"};p.__docgenInfo={description:"",methods:[],displayName:"WithCustomNoResultsComponent"};l.__docgenInfo={description:"",methods:[],displayName:"WithCustomResultItem"};d.__docgenInfo={description:"",methods:[],displayName:"WithResultItemExtensions"};n.parameters={...n.parameters,docs:{...n.parameters?.docs,source:{originalSource:`() => {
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
