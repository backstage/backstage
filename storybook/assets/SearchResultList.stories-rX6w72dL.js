import{j as e,r as o,Y as h}from"./iframe-BtvOo3VJ.js";import{s as y,M as S}from"./api-U5kvUz3j.js";import{c as L}from"./SearchResult-DFbNE2jZ.js";import{S as s}from"./SearchResultList-C9oKa9pT.js";import{S as q}from"./SearchContext-Ckt2ESy3.js";import{L as f}from"./ListItemText-5UTbDnM5.js";import{H as x}from"./DefaultResultListItem-Bwu13EFm.js";import{C as j}from"./icons-BwshQIT5.js";import{w as P,c as C}from"./appWrappers-CflYi_dm.js";import{L as w}from"./ListItem-DJzclcwB.js";import{L as A}from"./ListItemIcon-BWNimDlD.js";import{c as _}from"./Plugin-CTd4hgGl.js";import{S as R}from"./Grid-bbspS7Yu.js";import{L as W}from"./Link-DuzQegch.js";import"./preload-helper-PPVm8Dsz.js";import"./useAnalytics-CweZcKfC.js";import"./useAsync-DsG1JTfH.js";import"./useMountedState-CuBZjg5F.js";import"./lodash-D86qO5CC.js";import"./useElementFilter-BRycOcJl.js";import"./componentData-BJyiWzGY.js";import"./List-BKaInF8G.js";import"./ListContext-yu5jyXor.js";import"./translation-Cx7fcFsR.js";import"./EmptyState-vYjmjMBU.js";import"./makeStyles-DjdqxF1h.js";import"./Progress-D0DMOQKQ.js";import"./LinearProgress-CidPy5B9.js";import"./Box-BjWU-mET.js";import"./styled-Bb6o9QIt.js";import"./ResponseErrorPanel-DzHz7Pqc.js";import"./ErrorPanel-BJInRRho.js";import"./WarningPanel-BKprCLBC.js";import"./ExpandMore-MN1VmlY7.js";import"./AccordionDetails-CA-zSinN.js";import"./index-B9sM2jn7.js";import"./Collapse-QCUxA_52.js";import"./MarkdownContent-D61HB3Xn.js";import"./CopyTextButton-DN7gRREM.js";import"./useCopyToClipboard-Bf1TlcUk.js";import"./Tooltip-DxMg-KmR.js";import"./useObjectRef-DoQiTI_Y.js";import"./useOverlayTriggerState-ByoJ5Jcx.js";import"./utils-EfuOING2.js";import"./filterDOMProps-QA-AE9bE.js";import"./openLink-B4sF6Lbl.js";import"./number-nhn5OECu.js";import"./I18nProvider-2tNwmpId.js";import"./useFocusRing-UNBL1K6_.js";import"./useControlledState-Bussyi8Z.js";import"./useTooltipTriggerState-D_dQ6Maq.js";import"./animation-CMtB52UL.js";import"./useHover-BoxDAK9q.js";import"./ButtonIcon-B4hmXjD7.js";import"./Button-B949pR6m.js";import"./Label-DPNFIRgD.js";import"./Hidden-eHX5Bj47.js";import"./useLabel-CxKLn0mw.js";import"./useLabels-2pl0wiky.js";import"./useButton-DU8e_D9v.js";import"./usePress-CS85Dfaa.js";import"./textSelection-DeRxzHHU.js";import"./getMetaValue-Ciie50y4.js";import"./index-Bg82LqBH.js";import"./Divider-C--1B9LB.js";import"./CodeSnippet-DLUKJTDO.js";import"./useApp-BlgU15Pb.js";import"./index-CRhF2GZ1.js";import"./WebStorage-DvF1ziog.js";import"./isSymbol-KAsRF8ee.js";import"./isObject--vsEa_js.js";import"./toString-sUMc-blK.js";import"./useObservable-DtVtmIpa.js";import"./useIsomorphicLayoutEffect-DBeyQSI7.js";import"./BUIProvider-B_7dgsEJ.js";import"./useRouteRef-Dk9zvVxB.js";import"./index-BxIQf1PS.js";const v=C({id:"storybook.search.results.list.route"}),N=new S({results:[{type:"techdocs",document:{location:"search/search-result1",title:"Search Result 1",text:"Some text from the search result 1"}},{type:"custom",document:{location:"search/search-result2",title:"Search Result 2",text:"Some text from the search result 2"}}]}),st={title:"Plugins/Search/SearchResultList",component:s,decorators:[t=>P(e.jsx(h,{apis:[[y,N]],children:e.jsx(R,{container:!0,direction:"row",children:e.jsx(R,{item:!0,xs:12,children:e.jsx(t,{})})})}),{mountedRoutes:{"/":v}})],tags:["!manifest"]},n=()=>e.jsx(q,{children:e.jsx(s,{})}),a=()=>{const[t]=o.useState({types:["techdocs"]});return e.jsx(s,{query:t})},c=()=>{const[t]=o.useState({types:["techdocs"]});return e.jsx(h,{apis:[[y,{query:()=>new Promise(()=>{})}]],children:e.jsx(s,{query:t})})},u=()=>{const[t]=o.useState({types:["techdocs"]});return e.jsx(h,{apis:[[y,{query:()=>new Promise(()=>{throw new Error})}]],children:e.jsx(s,{query:t})})},m=()=>{const[t]=o.useState({types:["techdocs"]});return e.jsx(h,{apis:[[y,new S]],children:e.jsx(s,{query:t})})},p=()=>{const[t]=o.useState({types:["techdocs"]});return e.jsx(h,{apis:[[y,new S]],children:e.jsx(s,{query:t,noResultsComponent:e.jsx(f,{primary:"No results were found"})})})},D=t=>{const{icon:i,result:r}=t;return e.jsx(W,{to:r.location,children:e.jsxs(w,{alignItems:"flex-start",divider:!0,children:[i&&e.jsx(A,{children:i}),e.jsx(f,{primary:r.title,primaryTypographyProps:{variant:"h6"},secondary:r.text})]})})},l=()=>{const[t]=o.useState({types:["custom"]});return e.jsx(s,{query:t,renderResultItem:({type:i,document:r,highlight:g,rank:I})=>i==="custom"?e.jsx(D,{icon:e.jsx(j,{}),result:r,highlight:g,rank:I},r.location):e.jsx(x,{result:r},r.location)})},d=()=>{const[t]=o.useState({types:["techdocs"]}),r=_({id:"plugin"}).provide(L({name:"DefaultResultListItem",component:async()=>x}));return e.jsx(s,{query:t,children:e.jsx(r,{})})};n.__docgenInfo={description:"",methods:[],displayName:"Default"};a.__docgenInfo={description:"",methods:[],displayName:"WithQuery"};c.__docgenInfo={description:"",methods:[],displayName:"Loading"};u.__docgenInfo={description:"",methods:[],displayName:"WithError"};m.__docgenInfo={description:"",methods:[],displayName:"WithDefaultNoResultsComponent"};p.__docgenInfo={description:"",methods:[],displayName:"WithCustomNoResultsComponent"};l.__docgenInfo={description:"",methods:[],displayName:"WithCustomResultItem"};d.__docgenInfo={description:"",methods:[],displayName:"WithResultItemExtensions"};n.parameters={...n.parameters,docs:{...n.parameters?.docs,source:{originalSource:`() => {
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
