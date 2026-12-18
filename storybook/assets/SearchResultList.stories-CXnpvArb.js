import{j as e,r as o,Y as h}from"./iframe-CpWFrTv6.js";import{s as y,M as S}from"./api-CEKENfOd.js";import{c as L}from"./SearchResult-CU8chUl7.js";import{S as s}from"./SearchResultList-cSYpdNJC.js";import{S as q}from"./SearchContext-jLls_vRM.js";import{L as f}from"./ListItemText-C0E4OBOJ.js";import{H as x}from"./DefaultResultListItem-CBfpM5vY.js";import{C as j}from"./icons-CwGSAmk-.js";import{w as P,c as C}from"./appWrappers-DraHfE38.js";import{L as w}from"./ListItem-tUNMvU-N.js";import{L as A}from"./ListItemIcon-uMxfDcPj.js";import{c as _}from"./Plugin-Bf98Y3CK.js";import{S as R}from"./Grid-DhlLsH_3.js";import{L as W}from"./Link-DyMed6wB.js";import"./preload-helper-PPVm8Dsz.js";import"./useAnalytics-DNFcRVyM.js";import"./useAsync-C2SvNIhW.js";import"./useMountedState-Ba0ZEmvz.js";import"./lodash-dCeCRnk5.js";import"./useElementFilter-SkUDY2oX.js";import"./componentData-DdZ09z9j.js";import"./List-bF5gwweP.js";import"./ListContext-Cb6NnFp9.js";import"./translation-C6CfK4-b.js";import"./EmptyState-BUtF5cCT.js";import"./makeStyles-CCPj-u6P.js";import"./Progress-DqMdYzri.js";import"./LinearProgress-x_Wl3hwA.js";import"./Box-CnyjrPsv.js";import"./styled-Bx-xf_P6.js";import"./ResponseErrorPanel-Cd05-5Zl.js";import"./ErrorPanel-C08a8ERF.js";import"./WarningPanel-D-4QF34e.js";import"./ExpandMore-BvJ5njRe.js";import"./AccordionDetails-Cm7w17Ko.js";import"./index-B9sM2jn7.js";import"./Collapse-C-ygiXrm.js";import"./MarkdownContent-DCvkoxkf.js";import"./CopyTextButton-BIkL_Bzy.js";import"./useCopyToClipboard-CzZaD510.js";import"./Tooltip-CxmR2GKI.js";import"./useObjectRef-Dh2gEfa6.js";import"./useOverlayTriggerState-BO3IAucX.js";import"./utils-CDT9tY2S.js";import"./filterDOMProps-B_LRQ0gi.js";import"./openLink-CRSUmF9H.js";import"./number-BCCt_cUM.js";import"./I18nProvider-CRirKOMA.js";import"./useFocusRing-pSbT8Kry.js";import"./useControlledState-CaNP8dJw.js";import"./useTooltipTriggerState-DESMJc6F.js";import"./animation-Bv-wAIBN.js";import"./useHover-7UHS_zKF.js";import"./ButtonIcon-CQHl6QCn.js";import"./Button-DlvouDm0.js";import"./Label-Bvv7VhQS.js";import"./Hidden-Dcs5W3HO.js";import"./useLabel-D_sXTCHO.js";import"./useLabels-B3ziwJR7.js";import"./useButton-DcEy7E7O.js";import"./usePress-CWnBa2pr.js";import"./textSelection-DvdllXPZ.js";import"./getMetaValue-B5v1OLn3.js";import"./index-DFeG4DRW.js";import"./Divider-t2rllM9M.js";import"./CodeSnippet-BtyWKOZP.js";import"./useApp-Y5vqdHcZ.js";import"./index-D7Tj90YG.js";import"./WebStorage-DeMqnmX6.js";import"./isSymbol-KAsRF8ee.js";import"./isObject--vsEa_js.js";import"./toString-sUMc-blK.js";import"./useObservable-oJGJYXWl.js";import"./useIsomorphicLayoutEffect-BqJuEw3W.js";import"./BUIProvider-B0bo4_7X.js";import"./useRouteRef-B0L7KT_Z.js";import"./index-DNwdOTNG.js";const v=C({id:"storybook.search.results.list.route"}),N=new S({results:[{type:"techdocs",document:{location:"search/search-result1",title:"Search Result 1",text:"Some text from the search result 1"}},{type:"custom",document:{location:"search/search-result2",title:"Search Result 2",text:"Some text from the search result 2"}}]}),st={title:"Plugins/Search/SearchResultList",component:s,decorators:[t=>P(e.jsx(h,{apis:[[y,N]],children:e.jsx(R,{container:!0,direction:"row",children:e.jsx(R,{item:!0,xs:12,children:e.jsx(t,{})})})}),{mountedRoutes:{"/":v}})],tags:["!manifest"]},n=()=>e.jsx(q,{children:e.jsx(s,{})}),a=()=>{const[t]=o.useState({types:["techdocs"]});return e.jsx(s,{query:t})},c=()=>{const[t]=o.useState({types:["techdocs"]});return e.jsx(h,{apis:[[y,{query:()=>new Promise(()=>{})}]],children:e.jsx(s,{query:t})})},u=()=>{const[t]=o.useState({types:["techdocs"]});return e.jsx(h,{apis:[[y,{query:()=>new Promise(()=>{throw new Error})}]],children:e.jsx(s,{query:t})})},m=()=>{const[t]=o.useState({types:["techdocs"]});return e.jsx(h,{apis:[[y,new S]],children:e.jsx(s,{query:t})})},p=()=>{const[t]=o.useState({types:["techdocs"]});return e.jsx(h,{apis:[[y,new S]],children:e.jsx(s,{query:t,noResultsComponent:e.jsx(f,{primary:"No results were found"})})})},D=t=>{const{icon:i,result:r}=t;return e.jsx(W,{to:r.location,children:e.jsxs(w,{alignItems:"flex-start",divider:!0,children:[i&&e.jsx(A,{children:i}),e.jsx(f,{primary:r.title,primaryTypographyProps:{variant:"h6"},secondary:r.text})]})})},l=()=>{const[t]=o.useState({types:["custom"]});return e.jsx(s,{query:t,renderResultItem:({type:i,document:r,highlight:g,rank:I})=>i==="custom"?e.jsx(D,{icon:e.jsx(j,{}),result:r,highlight:g,rank:I},r.location):e.jsx(x,{result:r},r.location)})},d=()=>{const[t]=o.useState({types:["techdocs"]}),r=_({id:"plugin"}).provide(L({name:"DefaultResultListItem",component:async()=>x}));return e.jsx(s,{query:t,children:e.jsx(r,{})})};n.__docgenInfo={description:"",methods:[],displayName:"Default"};a.__docgenInfo={description:"",methods:[],displayName:"WithQuery"};c.__docgenInfo={description:"",methods:[],displayName:"Loading"};u.__docgenInfo={description:"",methods:[],displayName:"WithError"};m.__docgenInfo={description:"",methods:[],displayName:"WithDefaultNoResultsComponent"};p.__docgenInfo={description:"",methods:[],displayName:"WithCustomNoResultsComponent"};l.__docgenInfo={description:"",methods:[],displayName:"WithCustomResultItem"};d.__docgenInfo={description:"",methods:[],displayName:"WithResultItemExtensions"};n.parameters={...n.parameters,docs:{...n.parameters?.docs,source:{originalSource:`() => {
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
