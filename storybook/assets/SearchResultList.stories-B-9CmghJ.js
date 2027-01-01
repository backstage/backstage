import{j as e,r as o,Z as h}from"./iframe-BQijJ9-k.js";import{s as y,M as S}from"./api-DvM4iAXr.js";import{c as L}from"./SearchResult-DZa5vKiV.js";import{S as s}from"./SearchResultList-CRjhFiFe.js";import{S as q}from"./SearchContext-D2z6FL1l.js";import{L as f}from"./ListItemText-DZYFWinm.js";import{H as x}from"./DefaultResultListItem-BxyUQYDX.js";import{C as j}from"./icons-BJtCSYMT.js";import{w as P,c as C}from"./appWrappers-D9W6TI_H.js";import{L as w}from"./ListItem-BdpzqnY0.js";import{L as A}from"./ListItemIcon-Dk0nNc2S.js";import{c as _}from"./Plugin-BeZNQ-GU.js";import{S as R}from"./Grid-BOljSSdQ.js";import{L as W}from"./Link-Dik6rLBh.js";import"./preload-helper-PPVm8Dsz.js";import"./useAnalytics-Cr5q_2hM.js";import"./useAsync-CoYJRoLP.js";import"./useMountedState-C9b_TujA.js";import"./lodash-Df_iZ0BT.js";import"./useElementFilter-D7bGaQgT.js";import"./componentData-DFsiES8I.js";import"./List-5KRpfBsF.js";import"./ListContext-ClDIjyPj.js";import"./translation-BARV1lK6.js";import"./EmptyState-CUt82YDW.js";import"./makeStyles-DgpXs66I.js";import"./Progress-Tyli-d0H.js";import"./LinearProgress-fDdUtMXL.js";import"./Box-Dh2v2kXe.js";import"./styled-C7J0UE1m.js";import"./ResponseErrorPanel-ph5CZKhS.js";import"./ErrorPanel-C1pX7f56.js";import"./WarningPanel-CgvQqwWg.js";import"./ExpandMore-BbL192HE.js";import"./AccordionDetails-CODYMYrJ.js";import"./index-B9sM2jn7.js";import"./Collapse-B7StDv95.js";import"./MarkdownContent--ZsQtS5d.js";import"./CopyTextButton-Yob3ro56.js";import"./useCopyToClipboard-F-KOalkA.js";import"./index-3JNlK7vR.js";import"./Tooltip-BJSBYaxn.js";import"./useObjectRef-Bj0NYKXY.js";import"./useOverlayTriggerState-CEidx8x4.js";import"./utils-yf_V4vf2.js";import"./filterDOMProps-CGFj5bSJ.js";import"./openLink-DedvWc5P.js";import"./number-DYNl-le8.js";import"./I18nProvider-CFeBLniN.js";import"./useFocusRing-64vOhNoL.js";import"./useControlledState-Bk2X0dYt.js";import"./useTooltipTriggerState-CFQeZpfS.js";import"./animation-rAb3qa-p.js";import"./useHover-BOfuEraN.js";import"./ButtonIcon-Boczx9LZ.js";import"./Button-lyXAZNqR.js";import"./Label-R4P5q3yg.js";import"./Hidden-94En2gfb.js";import"./useLabel-DTcPSjUS.js";import"./useLabels-DmcuRGG6.js";import"./useButton-CbhGrxtC.js";import"./usePress-DQAdJR8p.js";import"./textSelection-C-JZZyz_.js";import"./getMetaValue-yeooMvCv.js";import"./index-BXTg2Gdz.js";import"./Divider-CxpBSFbp.js";import"./CodeSnippet-Cdb2UCks.js";import"./useApp-gBt0nKQY.js";import"./index-DC4ICdv5.js";import"./WebStorage-CO72Nfbi.js";import"./isSymbol-KAsRF8ee.js";import"./isObject--vsEa_js.js";import"./toString-sUMc-blK.js";import"./useObservable-B5nXfVzw.js";import"./useIsomorphicLayoutEffect-Dogvx9ds.js";import"./BUIProvider-BDKuD02b.js";import"./useRouteRef-BRfza487.js";import"./index-CvFFMRh9.js";const v=C({id:"storybook.search.results.list.route"}),N=new S({results:[{type:"techdocs",document:{location:"search/search-result1",title:"Search Result 1",text:"Some text from the search result 1"}},{type:"custom",document:{location:"search/search-result2",title:"Search Result 2",text:"Some text from the search result 2"}}]}),ot={title:"Plugins/Search/SearchResultList",component:s,decorators:[t=>P(e.jsx(h,{apis:[[y,N]],children:e.jsx(R,{container:!0,direction:"row",children:e.jsx(R,{item:!0,xs:12,children:e.jsx(t,{})})})}),{mountedRoutes:{"/":v}})],tags:["!manifest"]},n=()=>e.jsx(q,{children:e.jsx(s,{})}),a=()=>{const[t]=o.useState({types:["techdocs"]});return e.jsx(s,{query:t})},c=()=>{const[t]=o.useState({types:["techdocs"]});return e.jsx(h,{apis:[[y,{query:()=>new Promise(()=>{})}]],children:e.jsx(s,{query:t})})},m=()=>{const[t]=o.useState({types:["techdocs"]});return e.jsx(h,{apis:[[y,{query:()=>new Promise(()=>{throw new Error})}]],children:e.jsx(s,{query:t})})},u=()=>{const[t]=o.useState({types:["techdocs"]});return e.jsx(h,{apis:[[y,new S]],children:e.jsx(s,{query:t})})},p=()=>{const[t]=o.useState({types:["techdocs"]});return e.jsx(h,{apis:[[y,new S]],children:e.jsx(s,{query:t,noResultsComponent:e.jsx(f,{primary:"No results were found"})})})},D=t=>{const{icon:i,result:r}=t;return e.jsx(W,{to:r.location,children:e.jsxs(w,{alignItems:"flex-start",divider:!0,children:[i&&e.jsx(A,{children:i}),e.jsx(f,{primary:r.title,primaryTypographyProps:{variant:"h6"},secondary:r.text})]})})},l=()=>{const[t]=o.useState({types:["custom"]});return e.jsx(s,{query:t,renderResultItem:({type:i,document:r,highlight:g,rank:I})=>i==="custom"?e.jsx(D,{icon:e.jsx(j,{}),result:r,highlight:g,rank:I},r.location):e.jsx(x,{result:r},r.location)})},d=()=>{const[t]=o.useState({types:["techdocs"]}),r=_({id:"plugin"}).provide(L({name:"DefaultResultListItem",component:async()=>x}));return e.jsx(s,{query:t,children:e.jsx(r,{})})};n.__docgenInfo={description:"",methods:[],displayName:"Default"};a.__docgenInfo={description:"",methods:[],displayName:"WithQuery"};c.__docgenInfo={description:"",methods:[],displayName:"Loading"};m.__docgenInfo={description:"",methods:[],displayName:"WithError"};u.__docgenInfo={description:"",methods:[],displayName:"WithDefaultNoResultsComponent"};p.__docgenInfo={description:"",methods:[],displayName:"WithCustomNoResultsComponent"};l.__docgenInfo={description:"",methods:[],displayName:"WithCustomResultItem"};d.__docgenInfo={description:"",methods:[],displayName:"WithResultItemExtensions"};n.parameters={...n.parameters,docs:{...n.parameters?.docs,source:{originalSource:`() => {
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
}`,...c.parameters?.docs?.source}}};m.parameters={...m.parameters,docs:{...m.parameters?.docs,source:{originalSource:`() => {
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
}`,...m.parameters?.docs?.source}}};u.parameters={...u.parameters,docs:{...u.parameters?.docs,source:{originalSource:`() => {
  const [query] = useState<Partial<SearchQuery>>({
    types: ['techdocs']
  });
  return <TestApiProvider apis={[[searchApiRef, new MockSearchApi()]]}>
      <SearchResultList query={query} />
    </TestApiProvider>;
}`,...u.parameters?.docs?.source}}};p.parameters={...p.parameters,docs:{...p.parameters?.docs,source:{originalSource:`() => {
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
}`,...d.parameters?.docs?.source}}};const it=["Default","WithQuery","Loading","WithError","WithDefaultNoResultsComponent","WithCustomNoResultsComponent","WithCustomResultItem","WithResultItemExtensions"];export{n as Default,c as Loading,p as WithCustomNoResultsComponent,l as WithCustomResultItem,u as WithDefaultNoResultsComponent,m as WithError,a as WithQuery,d as WithResultItemExtensions,it as __namedExportsOrder,ot as default};
