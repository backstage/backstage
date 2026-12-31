import{j as e,r as o,Z as h}from"./iframe-CwWUWm1g.js";import{s as y,M as S}from"./api-D_qZ-KQL.js";import{c as L}from"./SearchResult-DYLWr_UD.js";import{S as s}from"./SearchResultList-DrV6NALu.js";import{S as q}from"./SearchContext-Cfenjh4F.js";import{L as f}from"./ListItemText-DR-6Mnxk.js";import{H as x}from"./DefaultResultListItem-Dhsm0Mu1.js";import{C as j}from"./icons-CAQu54Id.js";import{w as P,c as C}from"./appWrappers-DBy2U5xV.js";import{L as w}from"./ListItem-DUNqA_LU.js";import{L as A}from"./ListItemIcon-DBeN7PRw.js";import{c as _}from"./Plugin-CZhdXkMT.js";import{S as R}from"./Grid-i-4XhruL.js";import{L as W}from"./Link-DnzZ0Y3K.js";import"./preload-helper-PPVm8Dsz.js";import"./useAnalytics-BGX4IF7B.js";import"./useAsync-CoGcGSvT.js";import"./useMountedState-C7FyJObX.js";import"./lodash-BdiBT-R6.js";import"./useElementFilter-Czj8EZDC.js";import"./componentData-B3TGh8wl.js";import"./List-WELcCygH.js";import"./ListContext-E7U20hRO.js";import"./translation-CWC8uKNt.js";import"./EmptyState-DYQz9xeZ.js";import"./makeStyles-KYUPvA0v.js";import"./Progress-BZJvCZy2.js";import"./LinearProgress-Ds2T51f4.js";import"./Box-BT7us7bQ.js";import"./styled-Ci2gZWav.js";import"./ResponseErrorPanel-B4KdjhdX.js";import"./ErrorPanel-BH5lWkBB.js";import"./WarningPanel-3Hdl0yMu.js";import"./ExpandMore-RZv72-NC.js";import"./AccordionDetails-Z6CPz9dt.js";import"./index-B9sM2jn7.js";import"./Collapse-CP5TNAX_.js";import"./MarkdownContent-hGl_0nfm.js";import"./CopyTextButton-ksCXLrnJ.js";import"./useCopyToClipboard-BfhUWmgD.js";import"./Tooltip-CjgAJXdm.js";import"./useObjectRef-C68pJqtT.js";import"./useOverlayTriggerState-CWd1fJH4.js";import"./utils-D7nbKrI_.js";import"./filterDOMProps-1jJ--V1S.js";import"./openLink-Cbxvl05r.js";import"./number-Dh88PPGK.js";import"./I18nProvider-TPxM0BmI.js";import"./useFocusRing-G-yx658D.js";import"./useControlledState-DAmgUGCS.js";import"./useTooltipTriggerState-BU15ORw4.js";import"./animation-BX7KC8Qw.js";import"./useHover-Dh4ML6J6.js";import"./ButtonIcon-DclhHXHa.js";import"./Button-DN4is_lb.js";import"./Label-DthpEucm.js";import"./Hidden-BUGSwUl5.js";import"./useLabel-T72Tfjzj.js";import"./useLabels-BoECRFNF.js";import"./useButton-VDOwvPy8.js";import"./usePress-B3Nb7-uj.js";import"./textSelection-CA3al4w7.js";import"./getMetaValue-C3VdDk0h.js";import"./index-BPbKNnGu.js";import"./Divider-BfRx20Wl.js";import"./CodeSnippet-C-H7UQlo.js";import"./useApp-3SkXNntr.js";import"./index-C2_WtRPq.js";import"./WebStorage-B4NWj_eQ.js";import"./isSymbol-KAsRF8ee.js";import"./isObject--vsEa_js.js";import"./toString-sUMc-blK.js";import"./useObservable-D0fTfl0N.js";import"./useIsomorphicLayoutEffect-JOSHUPHX.js";import"./BUIProvider-BNSYUh1v.js";import"./useRouteRef-BOtrnv3c.js";import"./index-BDdHohtE.js";const v=C({id:"storybook.search.results.list.route"}),N=new S({results:[{type:"techdocs",document:{location:"search/search-result1",title:"Search Result 1",text:"Some text from the search result 1"}},{type:"custom",document:{location:"search/search-result2",title:"Search Result 2",text:"Some text from the search result 2"}}]}),st={title:"Plugins/Search/SearchResultList",component:s,decorators:[t=>P(e.jsx(h,{apis:[[y,N]],children:e.jsx(R,{container:!0,direction:"row",children:e.jsx(R,{item:!0,xs:12,children:e.jsx(t,{})})})}),{mountedRoutes:{"/":v}})],tags:["!manifest"]},n=()=>e.jsx(q,{children:e.jsx(s,{})}),a=()=>{const[t]=o.useState({types:["techdocs"]});return e.jsx(s,{query:t})},c=()=>{const[t]=o.useState({types:["techdocs"]});return e.jsx(h,{apis:[[y,{query:()=>new Promise(()=>{})}]],children:e.jsx(s,{query:t})})},u=()=>{const[t]=o.useState({types:["techdocs"]});return e.jsx(h,{apis:[[y,{query:()=>new Promise(()=>{throw new Error})}]],children:e.jsx(s,{query:t})})},m=()=>{const[t]=o.useState({types:["techdocs"]});return e.jsx(h,{apis:[[y,new S]],children:e.jsx(s,{query:t})})},p=()=>{const[t]=o.useState({types:["techdocs"]});return e.jsx(h,{apis:[[y,new S]],children:e.jsx(s,{query:t,noResultsComponent:e.jsx(f,{primary:"No results were found"})})})},D=t=>{const{icon:i,result:r}=t;return e.jsx(W,{to:r.location,children:e.jsxs(w,{alignItems:"flex-start",divider:!0,children:[i&&e.jsx(A,{children:i}),e.jsx(f,{primary:r.title,primaryTypographyProps:{variant:"h6"},secondary:r.text})]})})},l=()=>{const[t]=o.useState({types:["custom"]});return e.jsx(s,{query:t,renderResultItem:({type:i,document:r,highlight:g,rank:I})=>i==="custom"?e.jsx(D,{icon:e.jsx(j,{}),result:r,highlight:g,rank:I},r.location):e.jsx(x,{result:r},r.location)})},d=()=>{const[t]=o.useState({types:["techdocs"]}),r=_({id:"plugin"}).provide(L({name:"DefaultResultListItem",component:async()=>x}));return e.jsx(s,{query:t,children:e.jsx(r,{})})};n.__docgenInfo={description:"",methods:[],displayName:"Default"};a.__docgenInfo={description:"",methods:[],displayName:"WithQuery"};c.__docgenInfo={description:"",methods:[],displayName:"Loading"};u.__docgenInfo={description:"",methods:[],displayName:"WithError"};m.__docgenInfo={description:"",methods:[],displayName:"WithDefaultNoResultsComponent"};p.__docgenInfo={description:"",methods:[],displayName:"WithCustomNoResultsComponent"};l.__docgenInfo={description:"",methods:[],displayName:"WithCustomResultItem"};d.__docgenInfo={description:"",methods:[],displayName:"WithResultItemExtensions"};n.parameters={...n.parameters,docs:{...n.parameters?.docs,source:{originalSource:`() => {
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
